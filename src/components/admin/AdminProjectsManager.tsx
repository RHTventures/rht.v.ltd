import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Check,
  CheckSquare,
  Copy,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  Minus,
  Plus,
  RefreshCw,
  Search,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useEcosystem } from '../../context/EcosystemContext';
import { uploadPermanentMediaFile } from '../../lib/permanentMedia';
import type { ProjectItem, ProjectMilestone, ProjectStage, PublishStatus } from '../../types/cms';
import { slugify } from '../../utils/ecosystem';
import {
  clampProgress,
  computeMilestoneProgress,
  computePortfolioProjectStats,
  groupProjectsByBrand,
  PROJECT_STAGE_MAP,
  PROJECT_STAGES,
  resolveProjectProgress,
  resolveProjectStage,
} from '../../utils/projectTracking';
import { SafeImage } from '../shared/SafeImage';

const createEmptyProject = (nextSortOrder: number, defaultBrandSlug = ''): ProjectItem => ({
  id: `proj-${Date.now()}`,
  scope: 'corporate',
  slug: '',
  title: '',
  category: 'Product Engineering',
  year: `${new Date().getFullYear()} — Running`,
  role: '',
  summary: '',
  details: '',
  coverImageUrl: '',
  brandSlug: defaultBrandSlug,
  externalUrl: '',
  status: 'published',
  stage: 'in_progress',
  progress: 25,
  targetDate: 'Q4 2026',
  lead: '',
  currentUpdate: '',
  milestones: [
    { id: `ms-${Date.now()}-1`, title: 'Architecture & scope alignment', done: true, dueLabel: 'Phase 1' },
    { id: `ms-${Date.now()}-2`, title: 'Core implementation sprint', done: false, dueLabel: 'Phase 2' },
  ],
  featured: false,
  sortOrder: nextSortOrder,
});

export const AdminProjectsManager: React.FC = () => {
  const { projects, brands, mediaAssets, saveProject, deleteProject } = useEcosystem();
  const [searchParams, setSearchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState<'by_brand' | 'flat'>('by_brand');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [editingDraft, setEditingDraft] = useState<ProjectItem | null>(null);
  const [isNewDraft, setIsNewDraft] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [busyRowId, setBusyRowId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadStage, setUploadStage] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const orderedBrands = useMemo(
    () => [...brands].sort((a, b) => a.sortOrder - b.sortOrder),
    [brands]
  );

  const imageAssets = useMemo(
    () => mediaAssets.filter((m) => m.assetType === 'image' || m.assetType === 'logo'),
    [mediaAssets]
  );

  const stats = useMemo(() => computePortfolioProjectStats(projects), [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...projects]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .filter((p) => {
        if (brandFilter === '__holding__' && p.brandSlug) return false;
        if (brandFilter !== 'all' && brandFilter !== '__holding__' && p.brandSlug !== brandFilter) {
          return false;
        }
        if (stageFilter !== 'all' && resolveProjectStage(p) !== stageFilter) return false;
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.summary.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.lead || '').toLowerCase().includes(q) ||
          (p.currentUpdate || '').toLowerCase().includes(q)
        );
      });
  }, [projects, brandFilter, stageFilter, statusFilter, searchQuery]);

  const showAllBrandBuckets =
    brandFilter === 'all' && stageFilter === 'all' && statusFilter === 'all' && !searchQuery.trim();

  const brandGroups = useMemo(
    () =>
      groupProjectsByBrand(filteredProjects, orderedBrands, {
        includeEmptyBrands: showAllBrandBuckets,
      }),
    [filteredProjects, orderedBrands, showAllBrandBuckets]
  );

  // Support deep link /admin?tab=projects&brand=<slug> to open New Project pre-assigned to that brand
  useEffect(() => {
    const prefillBrand = searchParams.get('brand');
    if (prefillBrand) {
      const nextOrder = projects.length > 0 ? Math.max(...projects.map((p) => p.sortOrder)) + 1 : 1;
      setEditingDraft(createEmptyProject(nextOrder, prefillBrand));
      setIsNewDraft(true);
      setSlugTouched(false);
      setModalError(null);
      setShowMediaPicker(false);
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('brand');
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams, projects]);

  // Close editor modal on Escape
  useEffect(() => {
    if (!editingDraft) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !savingDraft) {
        setEditingDraft(null);
        setModalError(null);
        setShowMediaPicker(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingDraft, savingDraft]);

  const openNewProject = (prefillBrandSlug = '') => {
    const nextOrder = projects.length > 0 ? Math.max(...projects.map((p) => p.sortOrder)) + 1 : 1;
    setEditingDraft(createEmptyProject(nextOrder, prefillBrandSlug));
    setIsNewDraft(true);
    setSlugTouched(false);
    setModalError(null);
    setShowMediaPicker(false);
  };

  const openEditProject = (project: ProjectItem) => {
    setEditingDraft({
      ...project,
      stage: resolveProjectStage(project),
      progress: resolveProjectProgress(project),
      milestones: project.milestones ? project.milestones.map((m) => ({ ...m })) : [],
    });
    setIsNewDraft(false);
    setSlugTouched(true);
    setModalError(null);
    setShowMediaPicker(false);
  };

  const handleQuickPatch = async (
    project: ProjectItem,
    patch: Partial<ProjectItem>,
    successMsg: string
  ) => {
    setBusyRowId(project.id);
    setNotice(null);
    try {
      await saveProject({ ...project, ...patch });
      setNotice({ type: 'success', message: successMsg });
    } catch (err) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to update project.',
      });
    } finally {
      setBusyRowId(null);
    }
  };

  const handleDuplicate = async (project: ProjectItem) => {
    setBusyRowId(project.id);
    setNotice(null);
    try {
      const copyId = `proj-${Date.now()}`;
      const nextOrder = projects.length > 0 ? Math.max(...projects.map((p) => p.sortOrder)) + 1 : 1;
      await saveProject({
        ...project,
        id: copyId,
        title: `${project.title} (Copy)`,
        slug: `${slugify(project.slug || project.title)}-${Date.now().toString(36).slice(-4)}`,
        status: 'draft',
        sortOrder: nextOrder,
      });
      setNotice({ type: 'success', message: `Duplicated "${project.title}" as draft.` });
    } catch (err) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to duplicate project.',
      });
    } finally {
      setBusyRowId(null);
    }
  };

  const handleDelete = async (project: ProjectItem) => {
    setBusyRowId(project.id);
    setNotice(null);
    try {
      await deleteProject(project.id);
      setConfirmDeleteId(null);
      setNotice({ type: 'success', message: `Deleted "${project.title}".` });
    } catch (err) {
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete project.',
      });
    } finally {
      setBusyRowId(null);
    }
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDraft) return;
    setModalError(null);

    const trimmedTitle = editingDraft.title.trim();
    const trimmedSummary = editingDraft.summary.trim();
    if (!trimmedTitle) {
      setModalError('Project title is required.');
      return;
    }
    if (!trimmedSummary) {
      setModalError('Executive summary is required.');
      return;
    }

    const finalSlug = slugify(editingDraft.slug || trimmedTitle) || `project-${Date.now()}`;
    const cleanedMilestones = (editingDraft.milestones || []).filter((m) => m.title.trim().length > 0);
    const resolvedStage = editingDraft.stage || 'in_progress';
    const resolvedProgress =
      resolvedStage === 'launched' && editingDraft.progress === 0
        ? 100
        : clampProgress(editingDraft.progress, 0);

    setSavingDraft(true);
    try {
      await saveProject({
        ...editingDraft,
        title: trimmedTitle,
        slug: finalSlug,
        summary: trimmedSummary,
        category: editingDraft.category.trim() || 'Strategic Initiative',
        stage: resolvedStage,
        progress: resolvedProgress,
        milestones: cleanedMilestones,
      });
      setEditingDraft(null);
      setShowMediaPicker(false);
      setNotice({
        type: 'success',
        message: isNewDraft
          ? `Created "${trimmedTitle}" and synced to live project registry.`
          : `Saved updates and progress tracking for "${trimmedTitle}".`,
      });
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to save project to Firestore.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleCoverUpload = async (file: File) => {
    setUploadingCover(true);
    setUploadStage('Preparing image...');
    setModalError(null);
    try {
      const asset = await uploadPermanentMediaFile(file, {
        folder: 'projects',
        altText: editingDraft?.title || file.name,
        onProgress: (pct, label) => setUploadStage(`${pct}% — ${label}`),
      });
      setEditingDraft((prev) => (prev ? { ...prev, coverImageUrl: asset.url } : prev));
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Cover image upload failed.');
    } finally {
      setUploadingCover(false);
      setUploadStage('');
    }
  };

  const updateDraftMilestone = (id: string, patch: Partial<ProjectMilestone>) => {
    setEditingDraft((prev) => {
      if (!prev) return prev;
      const next = (prev.milestones || []).map((m) => (m.id === id ? { ...m, ...patch } : m));
      return { ...prev, milestones: next };
    });
  };

  const addDraftMilestone = () => {
    setEditingDraft((prev) => {
      if (!prev) return prev;
      const existing = prev.milestones || [];
      if (existing.length >= 20) return prev;
      return {
        ...prev,
        milestones: [
          ...existing,
          { id: `ms-${Date.now().toString(36)}`, title: '', done: false, dueLabel: '' },
        ],
      };
    });
  };

  const removeDraftMilestone = (id: string) => {
    setEditingDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        milestones: (prev.milestones || []).filter((m) => m.id !== id),
      };
    });
  };

  const syncProgressFromMilestones = () => {
    setEditingDraft((prev) => {
      if (!prev) return prev;
      const computed = computeMilestoneProgress(prev.milestones);
      if (computed === null) return prev;
      return { ...prev, progress: computed };
    });
  };

  const renderProjectRow = (project: ProjectItem, brandAccent: string, showBrandName = false) => {
    const stage = resolveProjectStage(project);
    const stageMeta = PROJECT_STAGE_MAP[stage];
    const progress = resolveProjectProgress(project);
    const milestones = project.milestones || [];
    const doneMilestones = milestones.filter((m) => m.done).length;
    const isBusy = busyRowId === project.id;
    const matchedBrand = project.brandSlug
      ? orderedBrands.find((b) => b.slug === project.brandSlug)
      : undefined;

    return (
      <div
        key={project.id}
        className="px-5 py-4 grid grid-cols-1 xl:grid-cols-12 gap-4 items-center hover:bg-white/[0.02] transition-colors"
      >
        {/* Identity & Update */}
        <div className="xl:col-span-4 flex items-start gap-3.5 min-w-0">
          <div className="w-16 h-11 rounded-md overflow-hidden border border-white/10 bg-[#111520] shrink-0 hidden sm:block">
            <SafeImage
              src={project.coverImageUrl}
              alt={project.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 min-w-0">
              <p className="text-sm font-medium text-[#F4F5F7] truncate">{project.title}</p>
              {project.featured && (
                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#C8A97E] shrink-0">
                  Featured
                </span>
              )}
            </div>
            <p className="text-xs text-[#98A0AE] truncate">
              {showBrandName ? `${matchedBrand ? matchedBrand.name : 'RHT Holding'} · ` : ''}
              {project.category}
              {project.targetDate ? ` · Target ${project.targetDate}` : project.year ? ` · ${project.year}` : ''}
              {project.lead ? ` · ${project.lead}` : ''}
            </p>
            {project.currentUpdate && (
              <p className="text-[11px] text-[#7A8291] truncate">{project.currentUpdate}</p>
            )}
          </div>
        </div>

        {/* Inline Operating Brand Reassignment + Stage Control */}
        <div className="xl:col-span-3 grid grid-cols-2 gap-2 items-center">
          <select
            aria-label={`Operating brand for ${project.title}`}
            disabled={isBusy}
            value={project.brandSlug || ''}
            onChange={(e) => {
              const nextSlug = e.target.value;
              const nextBrand = orderedBrands.find((b) => b.slug === nextSlug);
              void handleQuickPatch(
                project,
                { brandSlug: nextSlug },
                `Assigned "${project.title}" to ${nextBrand ? nextBrand.name : 'RHT Ventures Holding'}.`
              );
            }}
            className="w-full px-2.5 py-1.5 text-xs rounded-md bg-[#07080A] border border-white/12 text-[#D4D8E0] focus:outline-none focus:border-[#C8A97E] disabled:opacity-50"
          >
            <option value="">RHT Holding</option>
            {orderedBrands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-[2px] shrink-0"
              style={{ backgroundColor: stageMeta.color }}
              aria-hidden="true"
            />
            <select
              aria-label={`Delivery stage for ${project.title}`}
              disabled={isBusy}
              value={stage}
              onChange={(e) => {
                const nextStage = e.target.value as ProjectStage;
                const nextProgress =
                  nextStage === 'launched' ? 100 : resolveProjectProgress(project);
                void handleQuickPatch(
                  project,
                  { stage: nextStage, progress: nextProgress },
                  `Updated "${project.title}" stage to ${PROJECT_STAGE_MAP[nextStage].shortLabel}.`
                );
              }}
              className="w-full px-2 py-1.5 text-xs rounded-md bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E] disabled:opacity-50"
            >
              {PROJECT_STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Progress Bar + Quick Step Controls */}
        <div className="xl:col-span-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-mono tabular-nums text-[#F4F5F7] font-medium">{progress}%</span>
              {milestones.length > 0 && (
                <span className="text-[11px] font-mono tabular-nums text-[#7A8291]">
                  {doneMilestones}/{milestones.length} milestones
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={isBusy || progress <= 0}
                onClick={() =>
                  void handleQuickPatch(
                    project,
                    { progress: clampProgress(progress - 10) },
                    `Adjusted "${project.title}" progress to ${clampProgress(progress - 10)}%.`
                  )
                }
                aria-label={`Decrease progress for ${project.title} by 10%`}
                className="p-1 rounded border border-white/10 text-[#98A0AE] hover:text-white hover:border-white/25 disabled:opacity-35"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                type="button"
                disabled={isBusy || progress >= 100}
                onClick={() => {
                  const nextVal = clampProgress(progress + 10);
                  void handleQuickPatch(
                    project,
                    { progress: nextVal, ...(nextVal === 100 ? { stage: 'launched' as const } : {}) },
                    `Updated "${project.title}" progress to ${nextVal}%.`
                  );
                }}
                aria-label={`Increase progress for ${project.title} by 10%`}
                className="p-1 rounded border border-white/10 text-[#98A0AE] hover:text-white hover:border-white/25 disabled:opacity-35"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${progress}%`, backgroundColor: brandAccent }}
            />
          </div>
        </div>

        {/* Status + Actions */}
        <div className="xl:col-span-2 flex items-center xl:justify-end gap-2 flex-wrap">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => {
              const nextStatus: PublishStatus =
                project.status === 'published' ? 'draft' : 'published';
              void handleQuickPatch(
                project,
                { status: nextStatus },
                `Marked "${project.title}" as ${nextStatus}.`
              );
            }}
            className={`px-2 py-1 text-[11px] font-mono uppercase tracking-[0.1em] rounded border transition-colors whitespace-nowrap shrink-0 ${
              project.status === 'published'
                ? 'border-emerald-500/35 text-emerald-300 hover:border-emerald-400'
                : 'border-white/15 text-[#98A0AE] hover:text-white hover:border-white/30'
            }`}
          >
            {project.status}
          </button>

          <button
            type="button"
            onClick={() => openEditProject(project)}
            className="px-2.5 py-1 text-xs rounded border border-[#C8A97E]/40 text-[#C8A97E] hover:bg-[#C8A97E]/10 transition-colors whitespace-nowrap shrink-0"
          >
            Edit & Track
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleDuplicate(project)}
            aria-label={`Duplicate ${project.title}`}
            title="Duplicate as draft"
            className="p-1.5 rounded border border-white/10 text-[#98A0AE] hover:text-white hover:border-white/25 disabled:opacity-40"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>

          {confirmDeleteId === project.id ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleDelete(project)}
                className="px-2 py-1 text-[11px] rounded bg-red-500/20 border border-red-500/50 text-red-200 hover:bg-red-500/30 whitespace-nowrap"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-1.5 py-1 text-[11px] rounded border border-white/10 text-[#98A0AE] hover:text-white"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDeleteId(project.id)}
              aria-label={`Delete ${project.title}`}
              className="p-1.5 rounded border border-white/10 text-[#98A0AE] hover:text-red-300 hover:border-red-500/40"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-1.5">
            Delivery & Program Operations
          </p>
          <h1 className="font-display text-3xl font-light text-[#F4F5F7]">
            Projects & Progress Tracking
          </h1>
          <p className="text-sm text-[#98A0AE] mt-1">
            Create, assign, and track live running projects under each operating brand in real time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openNewProject(brandFilter !== 'all' && brandFilter !== '__holding__' ? brandFilter : '')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      {/* Flat Executive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-4 space-y-1.5">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#98A0AE]">
            Total Programs
          </p>
          <p className="font-display text-3xl font-light tabular-nums text-[#F4F5F7]">
            {stats.total}
          </p>
          <p className="text-xs text-[#7A8291] tabular-nums">{stats.published} published live</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-4 space-y-1.5">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#98A0AE]">
            Running Now
          </p>
          <p className="font-display text-3xl font-light tabular-nums text-[#C8A97E]">
            {stats.running}
          </p>
          <p className="text-xs text-[#7A8291] tabular-nums">{stats.launched} launched & operating</p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-4 space-y-1.5">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#98A0AE]">
            Average Delivery
          </p>
          <p className="font-display text-3xl font-light tabular-nums text-[#F4F5F7]">
            {stats.averageProgress}%
          </p>
          <div className="h-1 w-full rounded-full bg-white/[0.08] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#C8A97E]"
              style={{ width: `${stats.averageProgress}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-4 space-y-1.5">
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#98A0AE]">
            Active Brands
          </p>
          <p className="font-display text-3xl font-light tabular-nums text-[#F4F5F7]">
            {stats.brandsRepresented}
          </p>
          <p className="text-xs text-[#7A8291] tabular-nums">of {orderedBrands.length} registered brands</p>
        </div>
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-4 px-4 py-2.5 rounded-lg border text-xs ${
            notice.type === 'error'
              ? 'border-red-500/35 bg-red-500/10 text-red-200'
              : 'border-[#C8A97E]/30 bg-[#C8A97E]/10 text-[#E5CFA8]'
          }`}
        >
          <span>{notice.message}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-current opacity-70 hover:opacity-100"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter & View Controls */}
      <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-white/10 bg-[#07080A] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('by_brand')}
              className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'by_brand'
                  ? 'bg-[#C8A97E]/15 text-[#F4F5F7]'
                  : 'text-[#98A0AE] hover:text-white'
              }`}
            >
              By Brand
            </button>
            <button
              type="button"
              onClick={() => setViewMode('flat')}
              className={`px-3 py-1.5 text-xs rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'flat'
                  ? 'bg-[#C8A97E]/15 text-[#F4F5F7]'
                  : 'text-[#98A0AE] hover:text-white'
              }`}
            >
              All Projects
            </button>
          </div>

          <select
            aria-label="Filter projects by brand"
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
          >
            <option value="all">All Brands</option>
            {orderedBrands.map((b) => (
              <option key={b.id} value={b.slug}>
                {b.name}
              </option>
            ))}
            <option value="__holding__">RHT Ventures Holding</option>
          </select>

          <select
            aria-label="Filter projects by stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
          >
            <option value="all">All Stages</option>
            {PROJECT_STAGES.map((st) => (
              <option key={st.id} value={st.id}>
                {st.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter projects by publish status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-3.5 h-3.5 text-[#7A8291] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects, leads..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] placeholder:text-[#7A8291] focus:outline-none focus:border-[#C8A97E]"
          />
        </div>
      </div>

      {/* Projects List / Brand-Grouped Roster */}
      {filteredProjects.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-12 text-center space-y-3">
          <FolderKanban className="w-8 h-8 text-[#7A8291] mx-auto" />
          <p className="text-sm text-[#D4D8E0]">No projects match the active filters.</p>
          <p className="text-xs text-[#7A8291]">
            Reset your filters or launch a new project track under one of RHT Ventures&apos; operating brands.
          </p>
        </div>
      ) : viewMode === 'by_brand' ? (
        <div className="space-y-6">
          {brandGroups.map((group) => (
            <section
              key={group.key}
              className="rounded-xl border border-white/10 bg-[#0D0F14] overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-white/8 bg-[#0A0C11] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                    style={{ backgroundColor: group.accent }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-sm font-medium text-[#F4F5F7] truncate">{group.name}</h2>
                      <span className="text-[11px] font-mono text-[#7A8291] truncate hidden sm:inline">
                        {group.category}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs font-mono text-[#98A0AE] shrink-0">
                  <span className="tabular-nums">
                    {group.projects.length} {group.projects.length === 1 ? 'project' : 'projects'}
                  </span>
                  <span className="tabular-nums text-[#F4F5F7]">Avg {group.averageProgress}%</span>
                  <button
                    type="button"
                    onClick={() => openNewProject(group.slug || '')}
                    className="inline-flex items-center gap-1 text-[11px] text-[#C8A97E] hover:underline whitespace-nowrap"
                  >
                    <Plus className="w-3 h-3" /> Add under Brand
                  </button>
                </div>
              </div>

              <div className="divide-y divide-white/8">
                {group.projects.length === 0 ? (
                  <div className="px-5 py-4 flex items-center justify-between gap-4 text-xs text-[#7A8291]">
                    <span>No running projects assigned to {group.name} yet.</span>
                    <button
                      type="button"
                      onClick={() => openNewProject(group.slug || '')}
                      className="text-[#C8A97E] hover:underline whitespace-nowrap"
                    >
                      + Launch first project
                    </button>
                  </div>
                ) : (
                  group.projects.map((proj) => renderProjectRow(proj, group.accent, false))
                )}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="rounded-xl border border-white/10 bg-[#0D0F14] overflow-hidden divide-y divide-white/8">
          {filteredProjects.map((proj) => {
            const matchedBrand = orderedBrands.find((b) => b.slug === proj.brandSlug);
            return renderProjectRow(proj, matchedBrand?.theme.accent || '#C8A97E', true);
          })}
        </section>
      )}

      {/* Create / Edit & Progress Tracker Studio Modal */}
      {editingDraft && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isNewDraft ? 'Create Project' : `Edit ${editingDraft.title}`}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 sm:p-6"
          onClick={() => {
            if (!savingDraft) {
              setEditingDraft(null);
              setShowMediaPicker(false);
            }
          }}
        >
          <form
            onSubmit={(e) => void handleSaveDraft(e)}
            onClick={(e) => e.stopPropagation()}
            className="max-w-4xl w-full max-h-[90vh] overflow-y-auto rounded-xl border border-white/15 bg-[#0D0F14] text-[#F4F5F7] flex flex-col"
          >
            {/* Sticky Header */}
            <div className="sticky top-0 z-10 px-6 py-4 bg-[#0A0C10]/95 border-b border-white/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-[#C8A97E]" />
                <h2 className="text-sm font-medium text-[#F4F5F7]">
                  {isNewDraft ? 'Create Brand Running Project' : `Manage & Track: ${editingDraft.title || 'Project'}`}
                </h2>
              </div>
              <button
                type="button"
                disabled={savingDraft}
                onClick={() => {
                  setEditingDraft(null);
                  setShowMediaPicker(false);
                }}
                aria-label="Close project editor"
                className="p-1.5 rounded-lg text-[#98A0AE] hover:text-white hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {modalError && (
                <p
                  role="alert"
                  className="px-4 py-2.5 rounded-lg border border-red-500/35 bg-red-500/10 text-xs text-red-200"
                >
                  {modalError}
                </p>
              )}

              {/* Section 1: Core Identity & Brand Attribution */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                    Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingDraft.title}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditingDraft((prev) =>
                        prev
                          ? {
                              ...prev,
                              title: val,
                              slug: !slugTouched ? slugify(val) : prev.slug,
                            }
                          : prev
                      );
                    }}
                    placeholder="e.g., Gift Pacific Corporate Fulfillment Portal"
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                    Operating Brand
                  </label>
                  <select
                    value={editingDraft.brandSlug || ''}
                    onChange={(e) =>
                      setEditingDraft((prev) => (prev ? { ...prev, brandSlug: e.target.value } : prev))
                    }
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                  >
                    <option value="">RHT Ventures Holding (Parent)</option>
                    {orderedBrands.map((brand) => (
                      <option key={brand.id} value={brand.slug}>
                        {brand.name} ({brand.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    value={editingDraft.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setEditingDraft((prev) => (prev ? { ...prev, slug: e.target.value } : prev));
                    }}
                    placeholder="auto-generated-slug"
                    className="w-full px-3.5 py-2 text-xs font-mono rounded-lg bg-[#07080A] border border-white/12 text-[#D4D8E0] focus:outline-none focus:border-[#C8A97E]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                      Category
                    </label>
                    <input
                      type="text"
                      value={editingDraft.category}
                      onChange={(e) =>
                        setEditingDraft((prev) => (prev ? { ...prev, category: e.target.value } : prev))
                      }
                      placeholder="B2B Commerce"
                      className="w-full px-3 py-2 text-sm rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                      Scope
                    </label>
                    <select
                      value={editingDraft.scope}
                      onChange={(e) =>
                        setEditingDraft((prev) =>
                          prev ? { ...prev, scope: e.target.value as 'corporate' | 'personal' } : prev
                        )
                      }
                      className="w-full px-3 py-2 text-sm rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                    >
                      <option value="corporate">Corporate</option>
                      <option value="personal">Personal</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                      Target Window
                    </label>
                    <input
                      type="text"
                      value={editingDraft.targetDate || ''}
                      onChange={(e) =>
                        setEditingDraft((prev) => (prev ? { ...prev, targetDate: e.target.value } : prev))
                      }
                      placeholder="Q3 2026"
                      className="w-full px-3 py-2 text-sm rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                      Period / Year
                    </label>
                    <input
                      type="text"
                      value={editingDraft.year || ''}
                      onChange={(e) =>
                        setEditingDraft((prev) => (prev ? { ...prev, year: e.target.value } : prev))
                      }
                      placeholder="2025 — Running"
                      className="w-full px-3 py-2 text-sm rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                      Project Lead
                    </label>
                    <input
                      type="text"
                      value={editingDraft.lead || ''}
                      onChange={(e) =>
                        setEditingDraft((prev) => (prev ? { ...prev, lead: e.target.value } : prev))
                      }
                      placeholder="Lead or Squad Name"
                      className="w-full px-3 py-2 text-sm rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                      Executive Role
                    </label>
                    <input
                      type="text"
                      value={editingDraft.role || ''}
                      onChange={(e) =>
                        setEditingDraft((prev) => (prev ? { ...prev, role: e.target.value } : prev))
                      }
                      placeholder="Product Sponsor"
                      className="w-full px-3 py-2 text-sm rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Delivery Stage, Progress & Milestones Tracker */}
              <div className="pt-5 border-t border-white/10 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-[#C8A97E]">
                      Delivery Stage & Progress Tracker
                    </h3>
                    <p className="text-xs text-[#7A8291] mt-0.5">
                      Changes are saved cleanly to Firestore when you submit the form.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-2 text-xs text-[#D4D8E0] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editingDraft.featured)}
                        onChange={(e) =>
                          setEditingDraft((prev) => (prev ? { ...prev, featured: e.target.checked } : prev))
                        }
                        className="accent-[#C8A97E]"
                      />
                      Featured Program
                    </label>
                    <select
                      aria-label="Publish status"
                      value={editingDraft.status}
                      onChange={(e) =>
                        setEditingDraft((prev) =>
                          prev ? { ...prev, status: e.target.value as PublishStatus } : prev
                        )
                      }
                      className="px-2.5 py-1.5 text-xs rounded-md bg-[#07080A] border border-white/12 text-[#F4F5F7]"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                </div>

                {/* Stage Selector Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {PROJECT_STAGES.map((st) => {
                    const active = (editingDraft.stage || 'in_progress') === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          setEditingDraft((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  stage: st.id,
                                  ...(st.id === 'launched' ? { progress: 100 } : {}),
                                }
                              : prev
                          )
                        }
                        className={`px-3 py-2.5 rounded-lg border text-left transition-colors flex items-center gap-2 ${
                          active
                            ? 'border-[#C8A97E] bg-[#C8A97E]/12 text-[#F4F5F7]'
                            : 'border-white/10 bg-[#07080A] text-[#98A0AE] hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-[2px] shrink-0"
                          style={{ backgroundColor: st.color }}
                        />
                        <span className="text-xs truncate">{st.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Progress Slider & Number */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-[#07080A] border border-white/10 rounded-lg p-4">
                  <div className="md:col-span-8 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#98A0AE]">Completion Percentage</span>
                      <span className="font-mono tabular-nums text-[#C8A97E] font-medium">
                        {clampProgress(editingDraft.progress)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={clampProgress(editingDraft.progress)}
                      onChange={(e) =>
                        setEditingDraft((prev) =>
                          prev ? { ...prev, progress: clampProgress(Number(e.target.value)) } : prev
                        )
                      }
                      className="w-full accent-[#C8A97E] cursor-pointer"
                    />
                  </div>
                  <div className="md:col-span-4 flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={clampProgress(editingDraft.progress)}
                      onChange={(e) =>
                        setEditingDraft((prev) =>
                          prev ? { ...prev, progress: clampProgress(Number(e.target.value)) } : prev
                        )
                      }
                      className="w-20 px-2.5 py-1.5 text-sm font-mono tabular-nums rounded-md bg-[#0D0F14] border border-white/15 text-[#F4F5F7]"
                    />
                    <button
                      type="button"
                      onClick={syncProgressFromMilestones}
                      disabled={!editingDraft.milestones || editingDraft.milestones.length === 0}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md border border-white/15 text-xs text-[#D4D8E0] hover:border-[#C8A97E] disabled:opacity-40 whitespace-nowrap"
                    >
                      <RefreshCw className="w-3 h-3" /> Sync from Milestones
                    </button>
                  </div>
                </div>

                {/* Current Status Update */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                    Current Delivery Update (Live Status Note)
                  </label>
                  <input
                    type="text"
                    value={editingDraft.currentUpdate || ''}
                    onChange={(e) =>
                      setEditingDraft((prev) => (prev ? { ...prev, currentUpdate: e.target.value } : prev))
                    }
                    placeholder="e.g., Phase 2 QA passing; partner onboarding rollout scheduled next week."
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                  />
                </div>

                {/* Milestones Editor */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                      Delivery Milestones ({(editingDraft.milestones || []).length}/20)
                    </span>
                    <button
                      type="button"
                      onClick={addDraftMilestone}
                      disabled={(editingDraft.milestones || []).length >= 20}
                      className="inline-flex items-center gap-1 text-xs text-[#C8A97E] hover:underline disabled:opacity-40"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Milestone
                    </button>
                  </div>

                  {(editingDraft.milestones || []).length === 0 ? (
                    <p className="text-xs text-[#7A8291] px-4 py-3 rounded-lg border border-dashed border-white/10">
                      No milestones added yet. Add concrete phases to track delivery progress.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {(editingDraft.milestones || []).map((ms) => (
                        <div
                          key={ms.id}
                          className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 rounded-lg border border-white/10 bg-[#07080A]"
                        >
                          <button
                            type="button"
                            onClick={() => updateDraftMilestone(ms.id, { done: !ms.done })}
                            aria-label={ms.done ? 'Mark milestone incomplete' : 'Mark milestone complete'}
                            className="text-[#C8A97E] hover:text-[#E5CFA8] shrink-0 self-start sm:self-center"
                          >
                            {ms.done ? (
                              <CheckSquare className="w-4 h-4" />
                            ) : (
                              <Square className="w-4 h-4 text-[#7A8291]" />
                            )}
                          </button>
                          <input
                            type="text"
                            value={ms.title}
                            onChange={(e) => updateDraftMilestone(ms.id, { title: e.target.value })}
                            placeholder="Milestone title"
                            className={`flex-1 px-2.5 py-1.5 text-xs rounded bg-[#0D0F14] border border-white/10 focus:outline-none focus:border-[#C8A97E] ${
                              ms.done ? 'text-[#98A0AE] line-through' : 'text-[#F4F5F7]'
                            }`}
                          />
                          <input
                            type="text"
                            value={ms.dueLabel || ''}
                            onChange={(e) => updateDraftMilestone(ms.id, { dueLabel: e.target.value })}
                            placeholder="Target (e.g., Q2 2026)"
                            className="sm:w-36 px-2.5 py-1.5 text-xs font-mono rounded bg-[#0D0F14] border border-white/10 text-[#98A0AE] focus:outline-none focus:border-[#C8A97E]"
                          />
                          <button
                            type="button"
                            onClick={() => removeDraftMilestone(ms.id)}
                            aria-label="Remove milestone"
                            className="p-1.5 text-[#7A8291] hover:text-red-300 shrink-0 self-end sm:self-center"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Section 3: Summary, Brief & Cover Media */}
              <div className="pt-5 border-t border-white/10 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                    Executive Summary *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={editingDraft.summary}
                    onChange={(e) =>
                      setEditingDraft((prev) => (prev ? { ...prev, summary: e.target.value } : prev))
                    }
                    placeholder="Concise 1-2 sentence overview displayed in the brand running projects ledger."
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                    Architectural Brief & Scope Notes
                  </label>
                  <textarea
                    rows={3}
                    value={editingDraft.details || ''}
                    onChange={(e) =>
                      setEditingDraft((prev) => (prev ? { ...prev, details: e.target.value } : prev))
                    }
                    placeholder="Full delivery scope, architecture highlights, and governance details shown inside the project dossier."
                    className="w-full px-3.5 py-2 text-sm rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                      Cover Image
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingDraft.coverImageUrl || ''}
                        onChange={(e) =>
                          setEditingDraft((prev) =>
                            prev ? { ...prev, coverImageUrl: e.target.value } : prev
                          )
                        }
                        placeholder="https://... or media://..."
                        className="flex-1 px-3 py-2 text-xs font-mono rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                      />
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void handleCoverUpload(file);
                          e.target.value = '';
                        }}
                      />
                      <button
                        type="button"
                        disabled={uploadingCover}
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-xs text-[#D4D8E0] hover:border-[#C8A97E] whitespace-nowrap disabled:opacity-50"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        Upload
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowMediaPicker((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-white/15 text-xs text-[#D4D8E0] hover:border-[#C8A97E] whitespace-nowrap"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                        Library
                      </button>
                    </div>
                    {uploadingCover && (
                      <p className="text-[11px] font-mono text-[#C8A97E]">{uploadStage}</p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                      External Reference URL
                    </label>
                    <input
                      type="url"
                      value={editingDraft.externalUrl || ''}
                      onChange={(e) =>
                        setEditingDraft((prev) =>
                          prev ? { ...prev, externalUrl: e.target.value } : prev
                        )
                      }
                      placeholder="https://..."
                      className="w-full px-3.5 py-2 text-xs font-mono rounded-lg bg-[#07080A] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
                    />
                  </div>
                </div>

                {showMediaPicker && (
                  <div className="p-3 rounded-lg border border-white/10 bg-[#07080A] space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#98A0AE]">
                      <span>Select from Media Library ({imageAssets.length})</span>
                      <button
                        type="button"
                        onClick={() => setShowMediaPicker(false)}
                        className="text-[#C8A97E] hover:underline"
                      >
                        Close
                      </button>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-h-40 overflow-y-auto">
                      {imageAssets.map((asset) => (
                        <button
                          key={asset.id}
                          type="button"
                          onClick={() => {
                            setEditingDraft((prev) =>
                              prev ? { ...prev, coverImageUrl: asset.url } : prev
                            );
                            setShowMediaPicker(false);
                          }}
                          className="aspect-video rounded overflow-hidden border border-white/10 hover:border-[#C8A97E] bg-[#111520]"
                        >
                          <SafeImage
                            src={asset.url}
                            alt={asset.altText || asset.filename}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Footer */}
            <div className="sticky bottom-0 px-6 py-4 bg-[#0A0C10]/95 border-t border-white/10 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={savingDraft}
                onClick={() => {
                  setEditingDraft(null);
                  setShowMediaPicker(false);
                }}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs text-[#D4D8E0] hover:border-white/30"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingDraft || uploadingCover}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                {savingDraft ? 'Saving Project...' : isNewDraft ? 'Create Project' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

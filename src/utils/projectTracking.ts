import type { BrandEntity, ProjectItem, ProjectMilestone, ProjectStage } from '../types/cms';

export interface ProjectStageMeta {
  id: ProjectStage;
  label: string;
  shortLabel: string;
  color: string;
  defaultProgress: number;
}

export const PROJECT_STAGES: readonly ProjectStageMeta[] = [
  { id: 'planning', label: 'Planning & Scoping', shortLabel: 'Planning', color: '#8EA2C8', defaultProgress: 18 },
  { id: 'in_progress', label: 'Active Build', shortLabel: 'Running', color: '#C8A97E', defaultProgress: 62 },
  { id: 'review', label: 'Executive Review', shortLabel: 'In Review', color: '#D99B52', defaultProgress: 86 },
  { id: 'launched', label: 'Live & Operating', shortLabel: 'Launched', color: '#6FB48B', defaultProgress: 100 },
  { id: 'on_hold', label: 'Paused / Hold', shortLabel: 'On Hold', color: '#8C94A3', defaultProgress: 35 },
] as const;

export const PROJECT_STAGE_MAP: Record<ProjectStage, ProjectStageMeta> = PROJECT_STAGES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ProjectStage, ProjectStageMeta>
);

export function resolveProjectStage(project: Pick<ProjectItem, 'stage' | 'progress'>): ProjectStage {
  if (project.stage && project.stage in PROJECT_STAGE_MAP) {
    return project.stage;
  }
  if (typeof project.progress === 'number') {
    if (project.progress >= 100) return 'launched';
    if (project.progress >= 80) return 'review';
    if (project.progress <= 20) return 'planning';
  }
  return 'in_progress';
}

export function clampProgress(value: number | undefined | null, fallback = 0): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function computeMilestoneProgress(milestones: ProjectMilestone[] | undefined): number | null {
  if (!Array.isArray(milestones) || milestones.length === 0) return null;
  const completed = milestones.filter((m) => Boolean(m.done)).length;
  return Math.round((completed / milestones.length) * 100);
}

export function resolveProjectProgress(
  project: Pick<ProjectItem, 'progress' | 'stage' | 'milestones'>
): number {
  if (typeof project.progress === 'number' && Number.isFinite(project.progress)) {
    return clampProgress(project.progress);
  }
  const fromMilestones = computeMilestoneProgress(project.milestones);
  if (fromMilestones !== null) return fromMilestones;
  const stage = resolveProjectStage(project);
  return PROJECT_STAGE_MAP[stage].defaultProgress;
}

export interface BrandProjectGroup {
  key: string;
  brand: BrandEntity | null;
  name: string;
  category: string;
  accent: string;
  slug: string | null;
  projects: ProjectItem[];
  runningCount: number;
  averageProgress: number;
}

export interface GroupProjectsOptions {
  includeEmptyBrands?: boolean;
}

export function groupProjectsByBrand(
  projects: ProjectItem[],
  brands: BrandEntity[],
  options: GroupProjectsOptions = {}
): BrandProjectGroup[] {
  const { includeEmptyBrands = false } = options;
  const brandBySlug = new Map<string, BrandEntity>();
  const orderedBrands = [...brands].sort((a, b) => a.sortOrder - b.sortOrder);
  orderedBrands.forEach((b) => brandBySlug.set(b.slug, b));

  const buckets = new Map<string, ProjectItem[]>();
  for (const project of projects) {
    const matchedBrand = project.brandSlug ? brandBySlug.get(project.brandSlug) : undefined;
    const key = matchedBrand ? matchedBrand.slug : '__holding__';
    const existing = buckets.get(key) || [];
    existing.push(project);
    buckets.set(key, existing);
  }

  const groups: BrandProjectGroup[] = [];

  for (const brand of orderedBrands) {
    const list = buckets.get(brand.slug) || [];
    if (list.length === 0 && !includeEmptyBrands) continue;
    const sorted = [...list].sort((a, b) => a.sortOrder - b.sortOrder);
    const totalProgress = sorted.reduce((sum, p) => sum + resolveProjectProgress(p), 0);
    const runningCount = sorted.filter((p) => {
      const s = resolveProjectStage(p);
      return s === 'in_progress' || s === 'review' || s === 'planning';
    }).length;
    groups.push({
      key: brand.slug,
      brand,
      name: brand.name,
      category: brand.category,
      accent: brand.theme?.accent || '#C8A97E',
      slug: brand.slug,
      projects: sorted,
      runningCount,
      averageProgress: sorted.length > 0 ? Math.round(totalProgress / sorted.length) : 0,
    });
  }

  const holdingProjects = buckets.get('__holding__');
  if (holdingProjects && holdingProjects.length > 0) {
    const sorted = [...holdingProjects].sort((a, b) => a.sortOrder - b.sortOrder);
    const totalProgress = sorted.reduce((sum, p) => sum + resolveProjectProgress(p), 0);
    const runningCount = sorted.filter((p) => {
      const s = resolveProjectStage(p);
      return s === 'in_progress' || s === 'review' || s === 'planning';
    }).length;
    groups.push({
      key: '__holding__',
      brand: null,
      name: 'RHT Ventures Holding',
      category: 'Parent Corporate & Cross-Brand Initiatives',
      accent: '#C8A97E',
      slug: null,
      projects: sorted,
      runningCount,
      averageProgress: Math.round(totalProgress / sorted.length),
    });
  }

  return groups;
}

export function sanitizeMilestones(
  milestones: ProjectMilestone[] | undefined
): ProjectMilestone[] | undefined {
  if (!Array.isArray(milestones)) return undefined;
  const cleaned = milestones
    .slice(0, 20)
    .map((m, idx) => ({
      id: (m.id || `ms-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `ms-${idx + 1}`,
      title: (m.title || '').trim().slice(0, 140),
      done: Boolean(m.done),
      ...(m.dueLabel?.trim() ? { dueLabel: m.dueLabel.trim().slice(0, 40) } : {}),
    }))
    .filter((m) => m.title.length > 0);
  return cleaned;
}

export function computePortfolioProjectStats(projects: ProjectItem[]): {
  total: number;
  running: number;
  launched: number;
  published: number;
  averageProgress: number;
  brandsRepresented: number;
} {
  if (projects.length === 0) {
    return { total: 0, running: 0, launched: 0, published: 0, averageProgress: 0, brandsRepresented: 0 };
  }
  let running = 0;
  let launched = 0;
  let published = 0;
  let progressSum = 0;
  const brandSlugs = new Set<string>();

  for (const p of projects) {
    const stage = resolveProjectStage(p);
    if (stage === 'in_progress' || stage === 'review' || stage === 'planning') running += 1;
    if (stage === 'launched') launched += 1;
    if (p.status === 'published') published += 1;
    progressSum += resolveProjectProgress(p);
    if (p.brandSlug) brandSlugs.add(p.brandSlug);
  }

  return {
    total: projects.length,
    running,
    launched,
    published,
    averageProgress: Math.round(progressSum / projects.length),
    brandsRepresented: brandSlugs.size,
  };
}

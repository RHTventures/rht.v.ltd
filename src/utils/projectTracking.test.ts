import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampProgress,
  computeMilestoneProgress,
  computePortfolioProjectStats,
  groupProjectsByBrand,
  resolveProjectProgress,
  resolveProjectStage,
  sanitizeMilestones,
} from './projectTracking.ts';
import type { BrandEntity, ProjectItem } from '../types/cms.ts';

const MOCK_BRANDS: BrandEntity[] = [
  {
    id: 'b1',
    slug: 'cartstacks',
    name: 'CartStacks',
    category: 'SaaS Engineering',
    description: 'SaaS agency',
    status: 'published',
    sortOrder: 1,
    theme: {
      background: '#07080A',
      surface: '#0D0F14',
      accent: '#2ED573',
      text: '#FFFFFF',
      mutedText: '#999999',
      displayFont: 'Outfit',
      bodyFont: 'Outfit',
      borderRadius: 10,
    },
  },
  {
    id: 'b2',
    slug: 'aether-systems',
    name: 'Aether Systems',
    category: 'Spatial Systems',
    description: 'Hardware & software',
    status: 'published',
    sortOrder: 2,
    theme: {
      background: '#07080A',
      surface: '#0D0F14',
      accent: '#C8A97E',
      text: '#FFFFFF',
      mutedText: '#999999',
      displayFont: 'Outfit',
      bodyFont: 'Outfit',
      borderRadius: 10,
    },
  },
];

const MOCK_PROJECTS: ProjectItem[] = [
  {
    id: 'p1',
    scope: 'corporate',
    slug: 'checkout-engine',
    title: 'Checkout Engine v2',
    category: 'SaaS Core',
    summary: 'High-throughput storefront checkout',
    brandSlug: 'cartstacks',
    status: 'published',
    stage: 'in_progress',
    progress: 70,
    sortOrder: 1,
  },
  {
    id: 'p2',
    scope: 'corporate',
    slug: 'spatial-shell',
    title: 'Spatial Shell',
    category: 'WebGL',
    summary: 'Interactive product viewer',
    brandSlug: 'aether-systems',
    status: 'published',
    stage: 'launched',
    progress: 100,
    sortOrder: 2,
  },
  {
    id: 'p3',
    scope: 'corporate',
    slug: 'holding-governance',
    title: 'Holding Governance Suite',
    category: 'Operations',
    summary: 'Unlinked holding initiative',
    status: 'published',
    stage: 'planning',
    progress: 20,
    sortOrder: 3,
  },
];

test('groupProjectsByBrand orders brands by sortOrder and isolates holding initiatives cleanly', () => {
  const groups = groupProjectsByBrand(MOCK_PROJECTS, MOCK_BRANDS);
  assert.equal(groups.length, 3);
  assert.equal(groups[0].name, 'CartStacks');
  assert.equal(groups[0].averageProgress, 70);
  assert.equal(groups[0].runningCount, 1);
  assert.equal(groups[1].name, 'Aether Systems');
  assert.equal(groups[1].averageProgress, 100);
  assert.equal(groups[1].runningCount, 0);
  assert.equal(groups[2].key, '__holding__');
  assert.equal(groups[2].name, 'RHT Ventures Holding');
  assert.equal(groups[2].projects.length, 1);

  const withEmpty = groupProjectsByBrand([MOCK_PROJECTS[2]], MOCK_BRANDS, {
    includeEmptyBrands: true,
  });
  assert.equal(withEmpty.length, 3);
  assert.equal(withEmpty[0].name, 'CartStacks');
  assert.equal(withEmpty[0].projects.length, 0);
  assert.equal(withEmpty[0].averageProgress, 0);
  assert.equal(withEmpty[2].key, '__holding__');
});

test('computeMilestoneProgress calculates rounded completion percentages', () => {
  assert.equal(computeMilestoneProgress([]), null);
  assert.equal(
    computeMilestoneProgress([
      { id: '1', title: 'Discovery', done: true },
      { id: '2', title: 'Architecture', done: true },
      { id: '3', title: 'Launch', done: false },
    ]),
    67
  );
});

test('resolveProjectStage and resolveProjectProgress provide safe defaults for legacy records', () => {
  const legacy: ProjectItem = {
    id: 'legacy',
    scope: 'corporate',
    slug: 'legacy-proj',
    title: 'Legacy Project',
    category: 'Platform',
    summary: 'No stage or progress stored',
    status: 'published',
    sortOrder: 1,
  };
  assert.equal(resolveProjectStage(legacy), 'in_progress');
  assert.equal(resolveProjectProgress(legacy), 62);
  assert.equal(clampProgress(145), 100);
  assert.equal(clampProgress(-12), 0);
});

test('sanitizeMilestones drops blank entries and enforces the 20-item blueprint bound', () => {
  const many = Array.from({ length: 25 }, (_, i) => ({
    id: `m-${i}`,
    title: i === 0 ? '   ' : `Milestone ${i}`,
    done: i % 2 === 0,
  }));
  const cleaned = sanitizeMilestones(many);
  assert.ok(cleaned);
  assert.equal(cleaned.length, 19);
  assert.equal(cleaned[0].title, 'Milestone 1');
});

test('computePortfolioProjectStats computes live aggregate tracking metrics', () => {
  const stats = computePortfolioProjectStats(MOCK_PROJECTS);
  assert.deepEqual(stats, {
    total: 3,
    running: 2,
    launched: 1,
    published: 3,
    averageProgress: 63,
    brandsRepresented: 2,
  });
});

import test from 'node:test';
import assert from 'node:assert/strict';
import type { BrandEntity } from '../../types/cms';
import {
  computeFlowingMenuHeight,
  computeMagneticLean,
  mapBrandsToFlowingMenuItems,
  toCssBackgroundUrl,
  wrapMarqueeOffset,
} from './flowingMenuMath';

const makeBrand = (overrides: Partial<BrandEntity>): BrandEntity => ({
  id: 'b-1',
  slug: 'sample-brand',
  name: 'Sample Brand',
  category: 'Technology',
  description: 'Desc',
  status: 'published',
  sortOrder: 1,
  theme: {
    background: '#07080a',
    surface: '#120f17',
    accent: '#ffffff',
    text: '#ffffff',
    mutedText: '#98a0ae',
    displayFont: 'Outfit',
    bodyFont: 'Outfit',
    borderRadius: 12,
  },
  updatedAt: '2026-01-01T00:00:00Z',
  ...overrides,
});

test('wrapMarqueeOffset keeps scroll offset seamless within [-part, 0)', () => {
  assert.equal(wrapMarqueeOffset(0, 200), -200);
  assert.equal(wrapMarqueeOffset(-50, 200), -50);
  assert.equal(wrapMarqueeOffset(-250, 200), -50);
  assert.equal(wrapMarqueeOffset(40, 200), -160);
  assert.equal(wrapMarqueeOffset(10, 0), 0);
});

test('computeMagneticLean clamps to 30% of row height and respects reduced motion', () => {
  assert.equal(computeMagneticLean(null, 150, 150, 0.98, false), 0);
  assert.equal(computeMagneticLean(300, 150, 150, 0.98, true), 0);
  assert.equal(computeMagneticLean(225, 150, 150, 0.98, false), 0);
  assert.equal(computeMagneticLean(400, 150, 150, 0.98, false), 45);
  assert.equal(computeMagneticLean(0, 150, 150, 0.98, false), -45);
});

test('computeFlowingMenuHeight matches 600px for 4 brands and scales gracefully', () => {
  assert.equal(computeFlowingMenuHeight(4), 600);
  assert.equal(computeFlowingMenuHeight(3), 450);
  assert.equal(computeFlowingMenuHeight(5), 750);
  assert.equal(computeFlowingMenuHeight(1), 360);
});

test('mapBrandsToFlowingMenuItems filters drafts, sorts by sortOrder, and resolves fallback logo', () => {
  const items = mapBrandsToFlowingMenuItems([
    makeBrand({ id: '3', slug: 'cartstacks', name: 'CartStacks', sortOrder: 4, logoUrl: '/assets/cs.jpg' }),
    makeBrand({ id: 'd', slug: 'hidden', name: 'Hidden Draft', status: 'draft', sortOrder: 0 }),
    makeBrand({ id: '1', slug: 'aether', name: 'Aether Systems', sortOrder: 1, coverImageUrl: '/aether.jpg' }),
  ]);

  assert.equal(items.length, 2);
  assert.deepEqual(
    items.map((i) => ({ text: i.text, link: i.link, image: i.image })),
    [
      { text: 'Aether Systems', link: '/ventures/brands/aether', image: '/aether.jpg' },
      { text: 'CartStacks', link: '/ventures/brands/cartstacks', image: '/assets/cs.jpg' },
    ]
  );
});

test('toCssBackgroundUrl safely quotes paths containing quotes or spaces', () => {
  assert.equal(
    toCssBackgroundUrl('/assets/my brand "logo".png'),
    'url("/assets/my brand \\"logo\\".png")'
  );
  assert.equal(toCssBackgroundUrl('  '), undefined);
});

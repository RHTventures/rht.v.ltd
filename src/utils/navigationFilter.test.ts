import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePublicNavHref, selectHeaderNavigation } from './ecosystem.ts';
import type { NavigationItem } from '../types/cms.ts';

const SAMPLE_NAV: NavigationItem[] = [
  { id: 'nav-projects', location: 'header', label: 'Projects', href: '/projects', isExternal: false, isVisible: true, sortOrder: 5 },
  { id: 'nav-about', location: 'header', label: 'About', href: '/about', isExternal: false, isVisible: true, sortOrder: 1 },
  { id: 'nav-portfolio', location: 'header', label: 'Portfolio', href: '/portfolio', isExternal: false, isVisible: true, sortOrder: 2 },
  { id: 'nav-ventures', location: 'header', label: 'Ventures', href: '/ventures', isExternal: false, isVisible: true, sortOrder: 3 },
  { id: 'nav-brands', location: 'header', label: 'Brands', href: '/ventures/brands', isExternal: false, isVisible: true, sortOrder: 4 },
  { id: 'nav-hidden', location: 'header', label: 'Draft', href: '/draft', isExternal: false, isVisible: false, sortOrder: 6 },
  { id: 'foot-about', location: 'footer', label: 'About', href: '/about', isExternal: false, isVisible: true, sortOrder: 1 },
];

test('selectHeaderNavigation omits Portfolio/Ventures and maps About->/home, Brands->/brands, Projects->/projects', () => {
  const result = selectHeaderNavigation(SAMPLE_NAV);
  assert.deepEqual(
    result.map((item) => item.label),
    ['About', 'Brands', 'Projects']
  );
  assert.deepEqual(
    result.map((item) => item.href),
    ['/home', '/brands', '/projects']
  );
});

test('selectHeaderNavigation handles trailing slashes, legacy paths, and case-insensitive Portfolio label', () => {
  const dirtyNav: NavigationItem[] = [
    { id: '1', location: 'header', label: 'Portfolio ', href: '/portfolio/', isExternal: false, isVisible: true, sortOrder: 1 },
    { id: '2', location: 'header', label: 'Custom Portfolio', href: '/portfolio', isExternal: false, isVisible: true, sortOrder: 2 },
    { id: '3', location: 'header', label: 'Ventures', href: '/ventures/', isExternal: false, isVisible: true, sortOrder: 3 },
    { id: '4', location: 'header', label: 'About', href: '/about/', isExternal: false, isVisible: true, sortOrder: 4 },
    { id: '5', location: 'header', label: 'Brands', href: '/ventures/brands/', isExternal: false, isVisible: true, sortOrder: 5 },
  ];
  const result = selectHeaderNavigation(dirtyNav);
  assert.deepEqual(
    result.map((item) => item.href),
    ['/home', '/brands']
  );
  assert.equal(normalizePublicNavHref('/home'), '/home');
  assert.equal(normalizePublicNavHref('/brands'), '/brands');
  assert.equal(normalizePublicNavHref('/projects'), '/projects');
});

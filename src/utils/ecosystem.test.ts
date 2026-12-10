import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateVentureTelemetry,
  formatBytes,
  hasRolePermission,
  resolveBrandCssVariables,
  sanitizeUrl,
  slugify,
  validateEnquiryDraft,
} from './ecosystem';
import type { BrandEntity, BrandMetric, GlobalThemeSettings } from '../types/cms';

const baseGlobalTheme: GlobalThemeSettings = {
  mode: 'dark',
  primaryBackground: '#07080A',
  secondaryBackground: '#0D0F14',
  accentColor: '#C8A97E',
  displayFont: 'Outfit',
  baseFontSize: 16,
  borderRadius: 12,
  spacingScale: 'editorial',
  buttonStyle: 'rounded',
  headerSticky: true,
  footerShowBrands: true,
  animationsEnabled: true,
};

test('RBAC permission matrix isolates roles strictly', () => {
  assert.equal(hasRolePermission('super_admin', 'users:manage'), true);
  assert.equal(hasRolePermission('super_admin', 'calendar:manage'), true);
  assert.equal(hasRolePermission('brand_manager', 'brands:write'), true);
  assert.equal(hasRolePermission('brand_manager', 'users:manage'), false);
  assert.equal(hasRolePermission('brand_manager', 'settings:write'), false);
  assert.equal(hasRolePermission('editor', 'pages:write'), true);
  assert.equal(hasRolePermission('editor', 'brands:write'), false);
  assert.equal(hasRolePermission(null, 'overview:read'), false);
});

test('Brand visual identity is never overwritten by global theme updates', () => {
  const brandTheme = {
    background: '#080D0B',
    surface: '#101815',
    accent: '#7EA88E',
    text: '#EFF4F0',
    mutedText: '#9AB0A2',
    displayFont: 'Cormorant Garamond' as const,
    bodyFont: 'Plus Jakarta Sans' as const,
    borderRadius: 4,
  };
  const updatedGlobal: GlobalThemeSettings = {
    ...baseGlobalTheme,
    primaryBackground: '#FFFFFF',
    accentColor: '#FF0000',
    borderRadius: 24,
  };
  const cssVars = resolveBrandCssVariables(brandTheme, updatedGlobal);
  assert.equal(cssVars['--brand-bg'], '#080D0B');
  assert.equal(cssVars['--brand-accent'], '#7EA88E');
  assert.equal(cssVars['--brand-radius'], '4px');
  assert.match(cssVars['--brand-display-font'], /Outfit/);
  assert.match(cssVars['--brand-body-font'], /Outfit/);
});

test('URL sanitizer blocks javascript and unsafe data URIs while allowing safe routes', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeUrl('//evil.com/phish'), '');
  assert.equal(sanitizeUrl('/ventures/brands/aether-systems'), '/ventures/brands/aether-systems');
  assert.equal(sanitizeUrl('https://rhtventures.example'), 'https://rhtventures.example');
  assert.equal(sanitizeUrl('mailto:office@rhtventures.example'), 'mailto:office@rhtventures.example');
});

test('Slugify produces normalized URL slugs', () => {
  assert.equal(slugify('  Aether Spatial Systems Ltd.! '), 'aether-spatial-systems-ltd');
  assert.equal(slugify('Brand #2 — RHT'), 'brand-2-rht');
});

test('Venture telemetry aggregator computes deltas and ignores unpublished brands', () => {
  const brands: BrandEntity[] = [
    {
      id: 'b1',
      slug: 'alpha',
      name: 'Alpha',
      category: 'Tech',
      description: 'Desc',
      status: 'published',
      sortOrder: 1,
      theme: {
        background: '#000',
        surface: '#111',
        accent: '#C8A97E',
        text: '#FFF',
        mutedText: '#AAA',
        displayFont: 'Outfit',
        bodyFont: 'Plus Jakarta Sans',
        borderRadius: 8,
      },
    },
    {
      id: 'b2',
      slug: 'draft-co',
      name: 'Draft Co',
      category: 'Other',
      description: 'Desc',
      status: 'draft',
      sortOrder: 2,
      theme: {
        background: '#000',
        surface: '#111',
        accent: '#7EA88E',
        text: '#FFF',
        mutedText: '#AAA',
        displayFont: 'Outfit',
        bodyFont: 'Plus Jakarta Sans',
        borderRadius: 8,
      },
    },
  ];
  const metrics: BrandMetric[] = [
    {
      id: 'm1',
      brandId: 'b1',
      brandSlug: 'alpha',
      brandPublished: true,
      periodLabel: 'Phase 1',
      metricName: 'Readiness',
      value: 40,
      unit: '%',
      sortOrder: 1,
    },
    {
      id: 'm2',
      brandId: 'b1',
      brandSlug: 'alpha',
      brandPublished: true,
      periodLabel: 'Phase 2',
      metricName: 'Readiness',
      value: 72.5,
      unit: '%',
      sortOrder: 2,
    },
  ];

  const { chartData, summaries } = aggregateVentureTelemetry(brands, metrics);
  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].latestValue, 72.5);
  assert.equal(summaries[0].delta, 32.5);
  assert.equal(chartData.length, 2);
  assert.equal(chartData[1].alpha, 72.5);
});

test('Enquiry draft validation catches invalid fields and accepts valid enquiries', () => {
  assert.ok(validateEnquiryDraft({ name: 'A', email: 'a@b.com', subject: 'Hi there', message: 'Hello world from RHT' }));
  assert.ok(validateEnquiryDraft({ name: 'Alice', email: 'not-an-email', subject: 'Hi there', message: 'Hello world from RHT' }));
  assert.equal(
    validateEnquiryDraft({
      name: 'Alice Chen',
      email: 'alice@example.com',
      subject: 'Strategic Partnership',
      message: 'We would like to discuss collaboration opportunities with RHT Ventures.',
    }),
    null
  );
  assert.equal(formatBytes(1536), '1.5 KB');
});

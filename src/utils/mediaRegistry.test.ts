import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyMediaStorage,
  collectSiteMediaSlots,
  detectMediaKind,
  extractPermanentMediaId,
  findSlotsUsingUrl,
  isPermanentMediaUri,
  reassembleBase64Chunks,
  splitBase64IntoChunks,
  toPermanentMediaUri,
  validateMediaInputUrl,
} from './mediaRegistry';
import type { SiteMediaSnapshot } from './mediaRegistry';
import { isPdfFileCandidate, normalizeCvFilename } from './cvDownload';

function buildFixtureSnapshot(): SiteMediaSnapshot {
  return {
    founderProfile: {
      id: 'founder',
      kind: 'founder',
      name: 'Rahat Iqbal',
      headline: 'Founder',
      summary: 'Summary',
      portraitUrl: 'media://media-founder-01',
      heroImageUrl: 'https://cdn.example.com/hero.mp4',
      mediaGallery: [
        { id: 'fg-1', url: 'https://cdn.example.com/fg1.jpg', caption: 'Studio', alt: 'Studio' },
      ],
      isVisible: true,
    },
    corporateProfile: {
      id: 'corporate',
      kind: 'corporate',
      name: 'RHT Ventures Ltd.',
      headline: 'Holding',
      summary: 'Corp summary',
      heroImageUrl: '/uploads/old-broken.jpg',
      leadership: [
        { id: 'ld-1', name: 'Rahat Iqbal', role: 'MD', bio: 'Bio', avatarUrl: 'media://media-founder-01' },
      ],
      mediaGallery: [
        { id: 'cg-1', url: '/src/assets/images/rht_corporate_hq_1795733094299.jpg', caption: 'HQ', alt: 'HQ' },
      ],
      isVisible: true,
    },
    brands: [
      {
        id: 'brand-aether',
        slug: 'aether-systems',
        name: 'Aether Systems',
        category: 'Tech',
        description: 'Desc',
        coverImageUrl: 'media://media-aether-cover',
        logoUrl: 'https://cdn.example.com/aether-logo.svg',
        status: 'published',
        sortOrder: 1,
        theme: {
          background: '#000',
          surface: '#111',
          accent: '#fff',
          text: '#fff',
          mutedText: '#999',
          displayFont: 'Outfit',
          bodyFont: 'Plus Jakarta Sans',
          borderRadius: 8,
        },
        gallery: [
          { id: 'ag-1', url: 'https://cdn.example.com/aether-1.jpg', caption: 'Unit 1', alt: 'Unit 1' },
        ],
        seo: {
          title: 'Aether',
          description: 'Aether desc',
          ogImage: 'https://cdn.example.com/aether-og.jpg',
        },
      },
    ],
    projects: [
      {
        id: 'proj-1',
        scope: 'corporate',
        slug: 'proj-one',
        title: 'Project One',
        category: 'Platform',
        summary: 'Summary',
        coverImageUrl: 'media://media-proj-1',
        status: 'published',
        sortOrder: 1,
      },
    ],
    pages: [
      {
        id: 'page-home',
        slug: 'home',
        title: 'Home',
        routePath: '/',
        status: 'published',
        sortOrder: 1,
        sections: [
          {
            id: 'sec-hero',
            type: 'hero',
            heading: 'Hero',
            mediaUrl: 'https://cdn.example.com/home-hero.webm',
            backgroundTone: 'obsidian',
            spacing: 'spacious',
            layout: 'split',
            animation: 'fade-up',
            isVisible: true,
          },
        ],
        seo: {
          title: 'Home',
          description: 'Home desc',
          ogImage: 'https://cdn.example.com/home-og.jpg',
        },
      },
    ],
    siteSettings: {
      id: 'global',
      siteName: 'RHT Ventures Ltd.',
      maintenanceMode: false,
      theme: {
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
      },
      seoDefaults: {
        title: 'RHT',
        description: 'Desc',
        ogImage: 'media://media-global-og',
      },
    },
  };
}

test('permanent media URI helpers validate and extract asset IDs safely', () => {
  const uri = toPermanentMediaUri('media-123_abc');
  assert.equal(uri, 'media://media-123_abc');
  assert.equal(isPermanentMediaUri(uri), true);
  assert.equal(extractPermanentMediaId(uri), 'media-123_abc');

  assert.equal(isPermanentMediaUri('media://../etc/passwd'), false);
  assert.equal(extractPermanentMediaId('https://example.com/a.jpg'), null);
});

test('splitBase64IntoChunks and reassembleBase64Chunks round-trip accurately regardless of order', () => {
  const payload = 'A'.repeat(2048) + 'B'.repeat(2048) + 'C'.repeat(500);
  const chunks = splitBase64IntoChunks(payload, 1500);
  assert.equal(chunks.length, 4);

  const shuffled = chunks
    .map((data, index) => ({ index, data }))
    .reverse();
  const rebuilt = reassembleBase64Chunks(shuffled);
  assert.equal(rebuilt, payload);

  // Detect missing chunk index cleanly
  assert.throws(
    () => reassembleBase64Chunks([{ index: 0, data: 'abc' }, { index: 2, data: 'def' }]),
    /Missing media chunk at index 1/
  );
});

test('validateMediaInputUrl allows permanent media:// and https:// while blocking blob:, data:, javascript:', () => {
  assert.equal(validateMediaInputUrl('').valid, true);
  assert.equal(validateMediaInputUrl('media://media-abc123').valid, true);
  assert.equal(validateMediaInputUrl('https://cdn.example.com/photo.webp').valid, true);

  assert.equal(validateMediaInputUrl('blob:https://example.com/123').valid, false);
  assert.equal(validateMediaInputUrl('data:image/png;base64,AAAA').valid, false);
  assert.equal(validateMediaInputUrl('javascript:alert(1)').valid, false);
  assert.equal(validateMediaInputUrl(`https://example.com/${'a'.repeat(1205)}`).valid, false);
});

test('classifyMediaStorage and detectMediaKind categorize images, videos, permanent cloud, and legacy uploads', () => {
  assert.equal(classifyMediaStorage('media://media-123'), 'firestore');
  assert.equal(classifyMediaStorage('/uploads/170000-abc.png'), 'legacy_upload');
  assert.equal(classifyMediaStorage('/src/assets/images/founder.jpg'), 'bundled');
  assert.equal(classifyMediaStorage('https://cdn.example.com/video.mp4'), 'external');
  assert.equal(classifyMediaStorage(''), 'empty');

  assert.equal(detectMediaKind('https://cdn.example.com/clip.mp4'), 'video');
  assert.equal(detectMediaKind('https://cdn.example.com/clip.webm?token=1'), 'video');
  assert.equal(detectMediaKind('media://asset-1', 'video/mp4'), 'video');
  assert.equal(detectMediaKind('https://cdn.example.com/pic.webp'), 'image');
});

test('collectSiteMediaSlots tracks every image and video slot across profiles, brands, projects, pages, and SEO', () => {
  const slots = collectSiteMediaSlots(buildFixtureSnapshot());
  const paths = slots.map((s) => s.fieldPath);

  assert.ok(paths.includes('profiles/founder -> portraitUrl'));
  assert.ok(paths.includes('profiles/founder -> heroImageUrl'));
  assert.ok(paths.includes('profiles/founder -> mediaGallery[0].url'));
  assert.ok(paths.includes('profiles/corporate -> heroImageUrl'));
  assert.ok(paths.includes('profiles/corporate -> leadership[0].avatarUrl'));
  assert.ok(paths.includes('profiles/corporate -> mediaGallery[0].url'));
  assert.ok(paths.includes('brands/brand-aether -> coverImageUrl'));
  assert.ok(paths.includes('brands/brand-aether -> logoUrl'));
  assert.ok(paths.includes('brands/brand-aether -> gallery[0].url'));
  assert.ok(paths.includes('brands/brand-aether -> seo.ogImage'));
  assert.ok(paths.includes('projects/proj-1 -> coverImageUrl'));
  assert.ok(paths.includes('pages/page-home -> sections[0].mediaUrl'));
  assert.ok(paths.includes('pages/page-home -> seo.ogImage'));
  assert.ok(paths.includes('site_settings/global -> seoDefaults.ogImage'));

  const shared = findSlotsUsingUrl(slots, 'media://media-founder-01');
  assert.equal(shared.length, 2);
});

test('CV PDF helpers validate PDF candidates and normalize download filenames safely', () => {
  assert.equal(isPdfFileCandidate({ name: 'Rahat-CV.pdf', type: 'application/pdf' }), true);
  assert.equal(isPdfFileCandidate({ name: 'resume.PDF', type: '' }), true);
  assert.equal(isPdfFileCandidate({ name: 'file', type: 'application/pdf' }), true);
  assert.equal(isPdfFileCandidate({ name: 'photo.jpg', type: 'image/jpeg' }), false);
  assert.equal(isPdfFileCandidate({ name: 'doc.docx', type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), false);

  assert.equal(normalizeCvFilename('Rahat Iqbal CV', 'Rahat Iqbal'), 'Rahat-Iqbal-CV.pdf');
  assert.equal(normalizeCvFilename('executive_cv.pdf', 'Rahat Iqbal'), 'executive_cv.pdf');
  assert.equal(normalizeCvFilename('', 'Rahat Iqbal'), 'Rahat-Iqbal-CV.pdf');
  assert.equal(normalizeCvFilename('../secret/../../cv.pdf', 'Rahat Iqbal'), 'cv.pdf');
});


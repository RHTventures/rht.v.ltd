import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BIO_NAV_SECTION_SERIAL,
  CV_CAMPAIGNS,
  CV_CERTIFICATIONS,
  CV_CORE_SKILLS,
  CV_EDUCATION,
  CV_EXPERIENCE,
  CV_LANGUAGES,
  CV_LEADERSHIP,
  CV_PDF_ASSET_URL,
  CV_PROFILE,
  CV_PROVEN_STRENGTHS,
  CV_REFERENCES,
  CV_SIGNATURE_PROOF,
  filterPublishedVentures,
  resolveCvDownloadUrl,
} from './cvPortfolioData';
import type { BrandEntity } from '../../types/cms';

describe('cvPortfolioData', () => {
  it('follows the exact top navigation bar section serial', () => {
    assert.deepEqual(
      BIO_NAV_SECTION_SERIAL.map((s) => s.navLabel),
      ['Profile', 'Experience', 'Ventures', 'Projects', 'Resume', 'Contact']
    );
    assert.deepEqual(
      BIO_NAV_SECTION_SERIAL.map((s) => s.id),
      ['story', 'experience', 'ventures', 'campaigns', 'credentials', 'contact']
    );
  });

  it('keeps positioning and bullets concise without bloated walls of text', () => {
    assert.ok(CV_PROFILE.positioning.split(/\s+/).length <= 32);
    for (const exp of CV_EXPERIENCE) {
      assert.ok(exp.highlights.length >= 2 && exp.highlights.length <= 3);
      for (const line of exp.highlights) {
        assert.ok(line.length <= 130, `Highlight too verbose: ${line}`);
      }
    }
  });

  it('backs all 4 prominent strength pillars with concrete CV proof and capabilities', () => {
    assert.equal(CV_SIGNATURE_PROOF.focalValue, '+40%');
    assert.equal(CV_SIGNATURE_PROOF.evidenceRows.length, 4);
    assert.equal(CV_PROVEN_STRENGTHS.length, 4);
    for (const strength of CV_PROVEN_STRENGTHS) {
      assert.ok(strength.metric.length > 0);
      assert.equal(strength.proofPoints.length, 3);
      assert.equal(strength.capabilities.length, 5);
      assert.ok(strength.organizations.length >= 2);
      for (const point of strength.proofPoints) {
        assert.ok(point.detail.length <= 130, `Proof detail too verbose: ${point.detail}`);
      }
    }
  });

  it('includes complete CV records for skills, experience, campaigns, credentials, and references', () => {
    assert.equal(CV_CORE_SKILLS.length, 5);
    assert.equal(CV_EXPERIENCE.length, 5);
    assert.equal(CV_CAMPAIGNS.length, 3);
    assert.equal(CV_EDUCATION.length, 2);
    assert.equal(CV_CERTIFICATIONS.length, 3);
    assert.equal(CV_LEADERSHIP.length, 2);
    assert.equal(CV_LANGUAGES.length, 3);
    assert.equal(CV_REFERENCES.length, 2);
  });

  it('resolves CV download URL to attached PDF asset when CMS URL is blank', () => {
    assert.equal(resolveCvDownloadUrl(''), CV_PDF_ASSET_URL);
    assert.equal(resolveCvDownloadUrl('   '), CV_PDF_ASSET_URL);
    assert.equal(resolveCvDownloadUrl(undefined), CV_PDF_ASSET_URL);
    assert.equal(
      resolveCvDownloadUrl('https://cdn.example.com/custom.pdf'),
      'https://cdn.example.com/custom.pdf'
    );
  });

  it('filters published ventures and sorts deterministically by sortOrder', () => {
    const mockBrands = [
      { id: '2', name: 'Second', status: 'published', sortOrder: 2 },
      { id: '3', name: 'Draft', status: 'draft', sortOrder: 0 },
      { id: '1', name: 'First', status: 'published', sortOrder: 1 },
    ] as unknown as BrandEntity[];

    const result = filterPublishedVentures(mockBrands);
    assert.deepEqual(
      result.map((b) => b.name),
      ['First', 'Second']
    );
  });
});

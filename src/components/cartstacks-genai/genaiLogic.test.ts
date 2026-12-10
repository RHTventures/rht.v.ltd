import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatStatValue,
  getInitials,
  getTierBillingNote,
  getTierPrice,
  resolveFooterLinkHref,
} from './genaiLogic';
import { pricing, stats } from './data';

test('pricing billing cycle resolves yearly and monthly agency rates accurately', () => {
  const [website, squad, enterprise] = pricing.tiers;
  assert.equal(getTierPrice(website, 'yearly'), 2400);
  assert.equal(getTierPrice(website, 'monthly'), 3000);
  assert.equal(getTierPrice(squad, 'yearly'), 4800);
  assert.equal(getTierPrice(squad, 'monthly'), 6000);
  assert.equal(getTierPrice(enterprise, 'yearly'), 9600);
  assert.equal(getTierPrice(enterprise, 'monthly'), 12000);
  assert.equal(getTierBillingNote(squad, 'yearly'), 'billed quarterly or yearly');
  assert.equal(getTierBillingNote(squad, 'monthly'), 'billed monthly');
});

test('stat value formatter handles agency metrics, decimals, and suffixes', () => {
  assert.equal(formatStatValue(stats[0].value, stats[0].suffix), '65+');
  assert.equal(formatStatValue(stats[1].value, stats[1].suffix, stats[1].decimals), '4.9/5');
  assert.equal(formatStatValue(stats[2].value, stats[2].suffix), '14 days');
  assert.equal(formatStatValue(stats[3].value, stats[3].suffix, stats[3].decimals), '99.9%');
});

test('initials helper generates clean portrait fallbacks', () => {
  assert.equal(getInitials('Maya Alvarez'), 'MA');
  assert.equal(getInitials('Marcus Lim'), 'ML');
  assert.equal(getInitials('Single'), 'SI');
  assert.equal(getInitials(''), 'CS');
});

test('footer anchor resolver maps CartStacks agency anchors and keeps unmapped links at #', () => {
  assert.equal(resolveFooterLinkHref('Services', 'Overview'), '#top');
  assert.equal(resolveFooterLinkHref('Services', 'How it works'), '#how-it-works');
  assert.equal(resolveFooterLinkHref('Services', 'Integrations'), '#integrations');
  assert.equal(resolveFooterLinkHref('Services', 'Ownership'), '#privacy');
  assert.equal(resolveFooterLinkHref('Services', 'Pricing'), '#pricing');
  assert.equal(resolveFooterLinkHref('Services', 'Questions'), '#faq');
  assert.equal(resolveFooterLinkHref('Agency', 'Clients'), '#customers');
  assert.equal(resolveFooterLinkHref('Agency', 'Contact'), '#get-started');
  assert.equal(resolveFooterLinkHref('Resources', 'Service catalog'), '#product');
  assert.equal(resolveFooterLinkHref('Agency', 'Careers'), '#');
  assert.equal(resolveFooterLinkHref('Legal', 'Privacy'), '#');
});

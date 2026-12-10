import test from 'node:test';
import assert from 'node:assert/strict';
import { hexToRgba, resolveContactChannels } from './contactChannelDetails';

test('resolveContactChannels replaces CMS placeholder strings with verified public details', () => {
  const resolved = resolveContactChannels({
    siteEmail: 'rahatiqbal420@gmail.com',
    corporateLocation: 'Global Holding Structure (Editable in Admin CMS)',
    founderLocation: 'Editable in Admin CMS',
  });

  assert.equal(resolved.email, 'rahatiqbal420@gmail.com');
  assert.equal(resolved.phone, '+880 1308 050 850');
  assert.equal(resolved.location, 'Rampura, Dhaka, Bangladesh');
  assert.equal(resolved.mailtoHref, 'mailto:rahatiqbal420@gmail.com');
  assert.equal(resolved.telHref, 'tel:+8801308050850');
  assert.equal(
    resolved.mapsHref,
    'https://www.google.com/maps/search/?api=1&query=Rampura%2C%20Dhaka%2C%20Bangladesh'
  );
});

test('resolveContactChannels preserves real CMS location and phone when customized', () => {
  const resolved = resolveContactChannels({
    siteEmail: 'desk@rhtventures.com',
    corporateLocation: 'Gulshan 2, Dhaka, Bangladesh',
    phone: '+880 1700 112 233',
  });

  assert.equal(resolved.email, 'desk@rhtventures.com');
  assert.equal(resolved.location, 'Gulshan 2, Dhaka, Bangladesh');
  assert.equal(resolved.telHref, 'tel:+8801700112233');
});

test('hexToRgba converts 6-char, 3-char, and fallback hex colors cleanly', () => {
  assert.equal(hexToRgba('#C8A97E', 0.22), 'rgba(200, 169, 126, 0.22)');
  assert.equal(hexToRgba('#fff', 0.5), 'rgba(255, 255, 255, 0.5)');
  assert.equal(hexToRgba('invalid', 0.4), 'rgba(200, 169, 126, 0.4)');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getContrastRatio,
  parseColorToRgb,
  RELAY_DEFAULT_ACCENT,
  RELAY_DEFAULT_BG,
  resolveRelayTheme,
} from './brandTheme';
import {
  clampMeterIndex,
  meterIndexToPercent,
  ratioToMeterIndex,
  stepMeterIndex,
} from './meterMath';
import {
  buildFlowingMotes,
  buildOpticalGlints,
  buildOpticalStrandPath,
  computeLowLatencyLerp,
  computeRayCycleY,
  computeSpineX,
  computeTangentAngleDeg,
  computeVelocityEnergy,
  interpolateCurveSample,
  sampleSpineCurve,
} from './lightStreamMath';
import {
  BRAND_PAGE_LAYOUTS,
  DEFAULT_BRAND_PAGE_LAYOUT,
  getBrandPageLayoutMeta,
  isValidBrandPageLayout,
  resolveBrandPageLayout,
} from './brandLayouts';
import type { GlobalThemeSettings } from '../../types/cms';

const globalTheme: GlobalThemeSettings = {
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

test('resolveRelayTheme uses Relay near-black and lime default only when brand theme is omitted', () => {
  const resolved = resolveRelayTheme(undefined, globalTheme);
  assert.equal(resolved.bg, RELAY_DEFAULT_BG);
  assert.equal(resolved.accent, RELAY_DEFAULT_ACCENT);
  assert.equal(resolved.isLight, false);
  assert.equal(resolved.onAccent, '#0B0B0D');
});

test('resolveRelayTheme preserves each operating brand authentic isolated palette, fonts, and radius', () => {
  const brandAether = resolveRelayTheme(
    {
      background: '#07090E',
      surface: '#0E121B',
      accent: '#C8A97E',
      text: '#F3F5F8',
      mutedText: '#96A0B2',
      displayFont: 'Outfit',
      bodyFont: 'Plus Jakarta Sans',
      borderRadius: 10,
    },
    globalTheme
  );
  assert.equal(brandAether.isLight, false);
  assert.equal(brandAether.bg, '#07090E');
  assert.equal(brandAether.surface, '#0E121B');
  assert.equal(brandAether.accent, '#C8A97E');
  assert.match(brandAether.displayFont, /Outfit/);
  assert.equal(brandAether.radius, 10);

  const brandVeridian = resolveRelayTheme(
    {
      background: '#070C0A',
      surface: '#0E1713',
      accent: '#7EA88E',
      text: '#EEF4F0',
      mutedText: '#94A99B',
      displayFont: 'Cormorant Garamond',
      bodyFont: 'Plus Jakarta Sans',
      borderRadius: 6,
    },
    globalTheme
  );
  assert.equal(brandVeridian.isLight, false);
  assert.equal(brandVeridian.bg, '#070C0A');
  assert.equal(brandVeridian.accent, '#7EA88E');
  assert.match(brandVeridian.displayFont, /Outfit/);
  assert.match(brandVeridian.bodyFont, /Outfit/);
  assert.equal(brandVeridian.radius, 6);
});

test('resolveRelayTheme automatically lightens unreadable dark accents and adapts contrast for light brands', () => {
  const darkBrandWithDarkAccent = resolveRelayTheme(
    {
      background: '#07080A',
      surface: '#0F1115',
      accent: '#181E2B',
      text: '#F4F5F7',
      mutedText: '#6B7280',
      displayFont: 'Outfit',
      bodyFont: 'Plus Jakarta Sans',
      borderRadius: 12,
    },
    globalTheme
  );

  const bgRgb = parseColorToRgb(darkBrandWithDarkAccent.bg)!;
  const surfaceRgb = parseColorToRgb(darkBrandWithDarkAccent.surface)!;
  const accentTextRgb = parseColorToRgb(darkBrandWithDarkAccent.accentText)!;
  const textRgb = parseColorToRgb(darkBrandWithDarkAccent.text)!;
  const mutedRgb = parseColorToRgb(darkBrandWithDarkAccent.muted)!;
  assert.ok(getContrastRatio(accentTextRgb, surfaceRgb) >= 4.5);
  assert.ok(getContrastRatio(textRgb, bgRgb) >= 7.0);
  assert.ok(getContrastRatio(mutedRgb, surfaceRgb) >= 4.5);

  const lightBrand = resolveRelayTheme(
    {
      background: '#F7F5F0',
      surface: '#FFFFFF',
      accent: '#1D4ED8',
      text: '#111827',
      mutedText: '#6B7280',
      displayFont: 'Outfit',
      bodyFont: 'Plus Jakarta Sans',
      borderRadius: 8,
    },
    globalTheme
  );
  assert.equal(lightBrand.isLight, true);
  assert.equal(lightBrand.bg, '#F7F5F0');
  assert.equal(lightBrand.onAccent, '#FFFFFF');
  assert.ok(getContrastRatio(parseColorToRgb(lightBrand.accentText)!, parseColorToRgb(lightBrand.surface)!) >= 4.5);
});

test('resolveRelayTheme clamps extreme borderRadius values safely', () => {
  const clampedHigh = resolveRelayTheme({ borderRadius: 99 }, globalTheme);
  const clampedLow = resolveRelayTheme({ borderRadius: -10 }, globalTheme);
  assert.equal(clampedHigh.radius, 28);
  assert.equal(clampedLow.radius, 0);
});

test('DragMeter pure math handles clamping, drag snapping, percentages, and keyboard steps', () => {
  assert.equal(clampMeterIndex(-2, 4), 0);
  assert.equal(clampMeterIndex(9, 4), 3);
  assert.equal(clampMeterIndex(2, 1), 0);

  assert.equal(ratioToMeterIndex(0, 3), 0);
  assert.equal(ratioToMeterIndex(0.5, 3), 1);
  assert.equal(ratioToMeterIndex(0.84, 3), 2);
  assert.equal(ratioToMeterIndex(1.5, 3), 2);

  assert.equal(meterIndexToPercent(0, 3), 0);
  assert.equal(meterIndexToPercent(1, 3), 50);
  assert.equal(meterIndexToPercent(2, 3), 100);
  assert.equal(meterIndexToPercent(0, 1), 100);

  assert.equal(stepMeterIndex(1, 'ArrowRight', 3), 2);
  assert.equal(stepMeterIndex(1, 'ArrowLeft', 3), 0);
  assert.equal(stepMeterIndex(0, 'ArrowLeft', 3), 0);
  assert.equal(stepMeterIndex(0, 'End', 3), 2);
  assert.equal(stepMeterIndex(2, 'Home', 3), 0);
  assert.equal(stepMeterIndex(1, 'Enter', 3), null);
});

test('LightStream low-latency math is frame-rate independent, bounded, and smooth', () => {
  // Two 120Hz half-steps should converge identically to one 60Hz full-step
  const step60 = computeLowLatencyLerp(1 / 60, 34);
  const step120 = computeLowLatencyLerp(1 / 120, 34);
  const remaining60 = 1 - step60;
  const remaining120Twice = (1 - step120) * (1 - step120);
  assert.ok(Math.abs(remaining60 - remaining120Twice) < 1e-6);
  assert.ok(step60 > 0.35 && step60 < 0.65);
  assert.equal(computeLowLatencyLerp(0, 34), 0);

  // Velocity energy stays bounded in [0, 1] and increases monotonically with speed
  assert.equal(computeVelocityEnergy(0), 0);
  assert.equal(computeVelocityEnergy(40), 0);
  const slow = computeVelocityEnergy(400);
  const fast = computeVelocityEnergy(2200);
  assert.ok(slow > 0 && slow < fast && fast <= 1);
  assert.equal(computeVelocityEnergy(-2200), fast);

  // Spine x(y) stays inside viewport bounds and narrows braid cleanly under fast scroll
  const xIdle = computeSpineX({ docY: 600, width: 1440, timeSec: 1.2, strandOffset: 1, velocityBoost: 0 });
  const xCenter = computeSpineX({ docY: 600, width: 1440, timeSec: 1.2, strandOffset: 0, velocityBoost: 0 });
  const xFast = computeSpineX({ docY: 600, width: 1440, timeSec: 1.2, strandOffset: 1, velocityBoost: 1 });
  assert.ok(Number.isFinite(xIdle) && xIdle > 0 && xIdle < 1440);
  assert.ok(Math.abs(xFast - xCenter) < Math.abs(xIdle - xCenter));
});

test('LightStream SVG geometry generators produce valid C1 paths and bounded deterministic glints', () => {
  const path = buildOpticalStrandPath(1440, 4800, 0, 0, 68);
  assert.ok(path.startsWith('M '));
  assert.ok(path.includes(' Q '));
  assert.ok(path.includes(' L '));
  assert.ok(!path.includes('NaN'));
  assert.ok(!path.includes('Infinity'));

  // Compact viewport clamps safely
  const mobilePath = buildOpticalStrandPath(280, 400, -0.5, 0.2, 48);
  assert.ok(mobilePath.startsWith('M ') && mobilePath.includes(' Q '));

  const glintsA = buildOpticalGlints(1440, 4800);
  const glintsB = buildOpticalGlints(1440, 4800);
  assert.ok(glintsA.length >= 16 && glintsA.length <= 54);
  assert.deepEqual(glintsA, glintsB);
  for (const g of glintsA) {
    assert.ok(Number.isFinite(g.x) && Number.isFinite(g.y));
    assert.ok(g.y >= 12 && g.y <= 4788);
    assert.ok(g.r > 0 && g.opacity >= 0.35 && g.opacity <= 1);
  }

  // Straight down (+Y) yields 0deg; 45deg right-down yields -45deg; 45deg left-down yields +45deg
  assert.equal(computeTangentAngleDeg(100, 0, 100, 50), 0);
  assert.ok(Math.abs(computeTangentAngleDeg(0, 0, 50, 50) - -45) < 1e-6);
  assert.ok(Math.abs(computeTangentAngleDeg(50, 0, 0, 50) - 45) < 1e-6);
  assert.equal(computeTangentAngleDeg(10, 10, 10, 10), 0);

  // Precomputed lookup table produces monotonic y samples and smooth O(1) interpolation
  const samples = sampleSpineCurve(1440, 4800, 0, 0, 120);
  assert.equal(samples.length, 120);
  assert.equal(samples[0].y, 0);
  assert.equal(samples[samples.length - 1].y, 4800);
  const mid = interpolateCurveSample(samples, 0.5);
  assert.ok(Math.abs(mid.y - 2400) < 1e-3);
  assert.ok(mid.x > 0 && mid.x < 1440 && Number.isFinite(mid.angleDeg));
});

test('LightStream full Relay volumetric sweep enters upper-right, sweeps left, and tiles rays & motes cleanly', () => {
  // Enters boldly in upper-right behind hero GlassWindow and sweeps left into Capabilities
  const topRightX = computeSpineX({ docY: 40, width: 1440, timeSec: 0, strandOffset: 0 });
  const capabilitiesLeftX = computeSpineX({ docY: 1650, width: 1440, timeSec: 0, strandOffset: 0 });
  assert.ok(topRightX > 1050, `Expected upper-right hero entry > 1050px, got ${topRightX}`);
  assert.ok(capabilitiesLeftX < 420, `Expected left sweep < 420px, got ${capabilitiesLeftX}`);

  // Time-driven undulation visibly shifts the stream smoothly over time
  const atT0 = computeSpineX({ docY: 700, width: 1440, timeSec: 0, strandOffset: 0 });
  const atT1 = computeSpineX({ docY: 700, width: 1440, timeSec: 1.5, strandOffset: 0 });
  assert.notEqual(Number(atT0.toFixed(2)), Number(atT1.toFixed(2)));

  // Repeating vertical ray cycles always advance downward with time and stay spaced by cycleSpanPx
  const raysT0 = computeRayCycleY(1800, 1400, 0.25, 0, 220);
  const raysT1 = computeRayCycleY(1800, 1400, 0.25, 1, 220);
  assert.equal(raysT0.length, 4);
  assert.ok(Math.abs(raysT0[1] - raysT0[0] - 1400) < 1e-6);
  assert.ok(Math.abs(raysT1[0] - raysT0[0] - 220) < 1e-6);

  // Flowing mote seeds are deterministic and bounded across the wide ribbon
  const motesA = buildFlowingMotes(46);
  const motesB = buildFlowingMotes(46);
  assert.equal(motesA.length, 46);
  assert.deepEqual(motesA, motesB);
  for (const m of motesA) {
    assert.ok(m.cyclePhase >= 0 && m.cyclePhase < 1);
    assert.ok(m.lateralOffset >= -2.5 && m.lateralOffset <= 2.5);
    assert.ok(m.driftSpeed > 0 && m.radius > 0 && m.opacity >= 0.35 && m.opacity <= 1);
  }
});

test('Brand page layout registry saves Relay Volumetric Light Stream as the default selectable preset', () => {
  assert.equal(DEFAULT_BRAND_PAGE_LAYOUT, 'relay-lightstream');
  assert.equal(BRAND_PAGE_LAYOUTS.length, 3);
  assert.equal(resolveBrandPageLayout(undefined), 'relay-lightstream');
  assert.equal(resolveBrandPageLayout(null), 'relay-lightstream');
  assert.equal(resolveBrandPageLayout('unknown-layout'), 'relay-lightstream');
  assert.equal(resolveBrandPageLayout('editorial-monolith'), 'editorial-monolith');
  assert.equal(resolveBrandPageLayout('minimal-dossier'), 'minimal-dossier');

  assert.equal(isValidBrandPageLayout('relay-lightstream'), true);
  assert.equal(isValidBrandPageLayout('invalid'), false);

  const defaultMeta = getBrandPageLayoutMeta(undefined);
  assert.equal(defaultMeta.id, 'relay-lightstream');
  assert.equal(defaultMeta.includesLightStream, true);
  assert.equal(defaultMeta.includesPreloader, true);
  assert.equal(defaultMeta.includesKineticPlate, true);
  assert.ok(defaultMeta.savedFeatures.length >= 5);

  const dossierMeta = getBrandPageLayoutMeta('minimal-dossier');
  assert.equal(dossierMeta.id, 'minimal-dossier');
  assert.equal(dossierMeta.includesLightStream, false);
});



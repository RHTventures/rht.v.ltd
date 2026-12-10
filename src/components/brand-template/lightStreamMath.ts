export interface SpineSampleInput {
  docY: number;
  width: number;
  timeSec?: number;
  strandOffset?: number;
  velocityBoost?: number;
  phase?: number;
}

export interface OpticalGlint {
  x: number;
  y: number;
  r: number;
  opacity: number;
  isStar: boolean;
}

export interface SpineCurveSample {
  x: number;
  y: number;
  angleDeg: number;
}

export interface FlowingMoteSeed {
  id: number;
  /** Initial normalized vertical position in [0, 1) within a repeating vertical cycle */
  cyclePhase: number;
  /** Lateral offset multiplier across the wide ribbon [-2.6, 2.6] */
  lateralOffset: number;
  /** Downward drift speed in px/sec */
  driftSpeed: number;
  /** Base particle radius in px */
  radius: number;
  /** Twinkle angular frequency in rad/sec */
  twinkleFreq: number;
  /** Initial twinkle phase offset */
  twinklePhase: number;
  /** Whether to draw a 4-point diamond star flare */
  isStar: boolean;
  /** Peak opacity in [0.35, 1] */
  opacity: number;
}

export function computeLowLatencyLerp(dtSec: number, stiffness = 34): number {
  if (!Number.isFinite(dtSec) || dtSec <= 0) return 0;
  const clampedDt = Math.min(0.25, dtSec);
  const k = Math.max(0.1, stiffness);
  return 1 - Math.exp(-k * clampedDt);
}

export function computeVelocityEnergy(velocityPxPerSec: number): number {
  if (!Number.isFinite(velocityPxPerSec)) return 0;
  const absV = Math.abs(velocityPxPerSec);
  if (absV <= 60) return 0;
  return Math.max(0, Math.min(1, (absV - 60) / 2400));
}

/**
 * Full-page Relay sweeping volumetric light-stream spine:
 * - Enters dramatically from the upper-right behind the Hero tilting GlassWindow (~90% X),
 * - Sweeps diagonally down-left across the hero capability rail and into Capabilities (~15–22% X),
 * - Threads right through the center behind the mid-page BrandLogoPlate (~50% X),
 * - Continues weaving across Progress, Architecture, Archive, Initiatives, and CTA/Footer.
 * - Continuously breathes & undulates smoothly with `timeSec`, and tightens cleanly on fast scroll.
 */
export function computeSpineX({
  docY,
  width,
  timeSec = 0,
  strandOffset = 0,
  velocityBoost = 0,
  phase = 0,
}: SpineSampleInput): number {
  const safeW = Math.max(240, Number.isFinite(width) ? width : 1440);
  const safeY = Number.isFinite(docY) ? docY : 0;
  const safeT = Number.isFinite(timeSec) ? timeSec : 0;
  const centerX = safeW * 0.5;
  const isCompact = safeW < 768;

  // Wide Relay diagonal sweep: enters upper-right (cos ~ +1 at y=0) and weaves edge-to-edge
  const primaryAmp = isCompact ? Math.min(132, safeW * 0.36) : Math.min(585, safeW * 0.415);
  const primaryWave = Math.cos(safeY * 0.00192 - 0.14) * primaryAmp;

  // Living silk-ribbon harmonic undulation that travels smoothly down the stream over time
  const harmonicAmp = primaryAmp * 0.095;
  const harmonicWave =
    Math.sin(safeY * 0.0044 - safeT * 0.82 + phase * 1.15) * harmonicAmp +
    Math.cos(safeY * 0.0028 + safeT * 0.46) * (primaryAmp * 0.04);

  const vClamped = Math.max(0, Math.min(1, Number.isFinite(velocityBoost) ? velocityBoost : 0));

  // Wide multi-ribbon fan spread (~170px total across offsets [-2.5, +2.5] on desktop)
  const braidSpreadBase = isCompact ? 16 : 33;
  const braidTightening = 1 - vClamped * 0.38;
  const braidBreath = 0.78 + 0.22 * Math.sin(safeY * 0.0033 - safeT * 0.68 + phase * 2.2);
  const offsetPx = strandOffset * braidSpreadBase * braidTightening * braidBreath;

  const rawX = centerX + primaryWave + harmonicWave + offsetPx;
  const margin = isCompact ? 10 : 18;
  return Math.max(margin, Math.min(safeW - margin, rawX));
}

/**
 * Computes repeating vertical document-Y positions for continuously flowing curved rays
 * so every viewport slice (Hero through Footer) always displays active moving light rays.
 */
export function computeRayCycleY(
  viewportTopY: number,
  cycleSpanPx: number,
  normalizedPhase: number,
  timeSec: number,
  speedPxPerSec: number
): number[] {
  const safeSpan = Math.max(600, Number.isFinite(cycleSpanPx) ? cycleSpanPx : 1480);
  const safeTop = Number.isFinite(viewportTopY) ? viewportTopY : 0;
  const safeT = Number.isFinite(timeSec) ? timeSec : 0;
  const safeSpeed = Number.isFinite(speedPxPerSec) ? speedPxPerSec : 220;
  const travel = (normalizedPhase * safeSpan + safeT * safeSpeed) % safeSpan;
  const offsetInCycle = ((travel % safeSpan) + safeSpan) % safeSpan;

  const baseCycle = Math.floor((safeTop - safeSpan) / safeSpan) * safeSpan;
  const positions: number[] = [];
  for (let k = 0; k < 4; k++) {
    positions.push(baseCycle + k * safeSpan + offsetInCycle);
  }
  return positions;
}

/**
 * Generates deterministic drifting luminous motes and 4-point star glints distributed
 * across the wide volumetric ribbon.
 */
export function buildFlowingMotes(count = 44): FlowingMoteSeed[] {
  const safeCount = Math.max(8, Math.min(96, Math.round(count)));
  const motes: FlowingMoteSeed[] = [];

  for (let i = 0; i < safeCount; i++) {
    const h1 = Math.abs(Math.sin(i * 12.9898 + 4.1414) * 43758.5453) % 1;
    const h2 = Math.abs(Math.sin(i * 78.233 + 1.913) * 19341.231) % 1;
    const h3 = Math.abs(Math.sin(i * 39.425 + 7.771) * 28417.619) % 1;

    const isStar = i % 3 === 0;
    motes.push({
      id: i,
      cyclePhase: (i + h1 * 0.72) / safeCount,
      lateralOffset: (h2 * 2 - 1) * 2.45,
      driftSpeed: 32 + h3 * 68,
      radius: Number((isStar ? 1.45 + h1 * 1.35 : 0.95 + h2 * 1.45).toFixed(2)),
      twinkleFreq: 1.4 + h3 * 2.6,
      twinklePhase: h1 * Math.PI * 2,
      isStar,
      opacity: Number((0.46 + h2 * 0.5).toFixed(2)),
    });
  }

  return motes;
}

export function buildOpticalStrandPath(
  width: number,
  height: number,
  strandOffset = 0,
  phase = 0,
  stepPx = 68
): string {
  const safeW = Math.max(240, Number.isFinite(width) ? width : 1440);
  const safeH = Math.max(240, Number.isFinite(height) ? height : 1200);
  const safeStep = Math.max(24, Math.min(160, Number.isFinite(stepPx) ? stepPx : 68));

  const points: Array<{ x: number; y: number }> = [];
  for (let y = 0; y < safeH; y += safeStep) {
    points.push({
      x: computeSpineX({ docY: y, width: safeW, strandOffset, phase }),
      y,
    });
  }
  points.push({
    x: computeSpineX({ docY: safeH, width: safeW, strandOffset, phase }),
    y: safeH,
  });

  if (points.length < 2) {
    return `M ${(safeW * 0.5).toFixed(1)} 0 L ${(safeW * 0.5).toFixed(1)} ${safeH.toFixed(1)}`;
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) * 0.5;
    const midY = (curr.y + next.y) * 0.5;
    d += ` Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export function buildOpticalGlints(width: number, height: number): OpticalGlint[] {
  const safeW = Math.max(240, Number.isFinite(width) ? width : 1440);
  const safeH = Math.max(240, Number.isFinite(height) ? height : 1200);
  const count = Math.max(16, Math.min(54, Math.round(safeH / 120)));
  const isCompact = safeW < 768;
  const glints: OpticalGlint[] = [];

  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count;
    const jitterY = Math.sin(i * 12.9898) * 18;
    const y = Math.max(12, Math.min(safeH - 12, t * safeH + jitterY));
    const lateralSign = i % 2 === 0 ? 1 : -1;
    const lateralMag = (0.35 + ((i * 7) % 11) / 11) * (isCompact ? 22 : 56);
    const spineX = computeSpineX({ docY: y, width: safeW, strandOffset: 0 });
    const x = Math.max(10, Math.min(safeW - 10, spineX + lateralSign * lateralMag));
    const isStar = i % 3 === 0;
    const r = Number((isStar ? 1.3 + ((i * 5) % 4) * 0.4 : 0.9 + ((i * 3) % 4) * 0.35).toFixed(2));
    const opacity = Number((0.42 + ((i * 13) % 10) * 0.055).toFixed(2));
    glints.push({
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
      r,
      opacity: Math.max(0.35, Math.min(1, opacity)),
      isStar,
    });
  }

  return glints;
}

export function computeTangentAngleDeg(x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return 0;
  if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return 0;
  const deg = (-Math.atan2(dx, dy) * 180) / Math.PI;
  return Object.is(deg, -0) ? 0 : deg;
}

export function sampleSpineCurve(
  width: number,
  height: number,
  strandOffset = 0,
  phase = 0,
  sampleCount = 160
): SpineCurveSample[] {
  const safeW = Math.max(240, Number.isFinite(width) ? width : 1440);
  const safeH = Math.max(240, Number.isFinite(height) ? height : 1200);
  const count = Math.max(8, Math.min(400, Math.round(sampleCount)));
  const rawPts: Array<{ x: number; y: number }> = new Array(count);

  for (let i = 0; i < count; i++) {
    const y = (i / (count - 1)) * safeH;
    rawPts[i] = {
      x: computeSpineX({ docY: y, width: safeW, strandOffset, phase }),
      y,
    };
  }

  return rawPts.map((pt, i) => {
    const prev = rawPts[Math.max(0, i - 1)];
    const next = rawPts[Math.min(count - 1, i + 1)];
    return {
      x: pt.x,
      y: pt.y,
      angleDeg: computeTangentAngleDeg(prev.x, prev.y, next.x, next.y),
    };
  });
}

export function interpolateCurveSample(
  samples: SpineCurveSample[],
  t: number
): SpineCurveSample {
  if (samples.length === 0) return { x: 0, y: 0, angleDeg: 0 };
  if (samples.length === 1) return samples[0];
  const clamped = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
  const scaled = clamped * (samples.length - 1);
  const idx = Math.min(samples.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const a = samples[idx];
  const b = samples[idx + 1];
  return {
    x: a.x + (b.x - a.x) * frac,
    y: a.y + (b.y - a.y) * frac,
    angleDeg: a.angleDeg + (b.angleDeg - a.angleDeg) * frac,
  };
}

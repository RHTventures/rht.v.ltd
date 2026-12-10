/**
 * Pure spring & optical refraction physics for the hero founder portrait.
 * Evolved from the original LiquidImage damped harmonic ripple with:
 *  - Reversed inward-gathering wave polarity and silk-smooth damping
 *  - Seam-free bounded counter-directional wave field advection (no baseFrequency jitter)
 *  - Velocity-coupled micro chromatic aberration (prismatic RGB edge split)
 *  - Subtle 3D magnetic tilt, reversed parallax, and silhouette sheen coordinates
 */

export interface FluidPortraitState {
  hovered: boolean;
  active: boolean;
  /** Current SVG feDisplacementMap scale (negative = reversed inward crest) */
  scale: number;
  scaleVel: number;
  targetScale: number;
  /** Reversed counter-flow wave field offsets (px, strictly bounded to stay seam-free) */
  offsetX: number;
  offsetY: number;
  targetOffsetX: number;
  targetOffsetY: number;
  /** Ambient breathing phase (radians) while hovered */
  breathPhase: number;
  /** Smoothed directional chromatic split vector (px) */
  chromaX: number;
  chromaY: number;
  targetChromaX: number;
  targetChromaY: number;
  /** Normalized cursor position inside portrait [0..1] */
  pointerX: number;
  pointerY: number;
  /** Smoothed tilt coordinates [-1..1] */
  tiltX: number;
  tiltY: number;
  /** Smooth hover presence [0..1] driving elevation, zoom, sheen & micro-grade */
  hoverMix: number;
  /** Subtle sheen intensity [0..1] boosted lightly by sweep motion */
  sheenAlpha: number;
}

export interface FluidVisualParams {
  filterActive: boolean;
  dispScale: number;
  offsetX: number;
  offsetY: number;
  chromaRx: number;
  chromaRy: number;
  chromaBx: number;
  chromaBy: number;
  rotateXDeg: number;
  rotateYDeg: number;
  translateXPx: number;
  translateYPx: number;
  zoom: number;
  brightness: number;
  contrast: number;
  sheenXPercent: number;
  sheenYPercent: number;
  sheenOpacity: number;
  transformCss: string;
}

// Tuned for velvety, weightless modern editorial motion (softer than legacy 140/13)
export const FLUID_WAVE_TENSION = 72;
export const FLUID_WAVE_FRICTION = 10.5;
export const FLUID_MAX_SCALE = 28;
export const FLUID_MAX_OFFSET = 32;
export const FLUID_MAX_CHROMA = 3.0;
export const FLUID_MAX_TILT_Y_DEG = 3.2;
export const FLUID_MAX_TILT_X_DEG = 2.4;
export const FLUID_MAX_SHIFT_X_PX = 6.5;
export const FLUID_MAX_SHIFT_Y_PX = 5.0;
export const FLUID_HOVER_ZOOM = 1.022;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function createInitialFluidState(): FluidPortraitState {
  return {
    hovered: false,
    active: false,
    scale: 0,
    scaleVel: 0,
    targetScale: 0,
    offsetX: 0,
    offsetY: 0,
    targetOffsetX: 0,
    targetOffsetY: 0,
    breathPhase: 0,
    chromaX: 0,
    chromaY: 0,
    targetChromaX: 0,
    targetChromaY: 0,
    pointerX: 0.5,
    pointerY: 0.5,
    tiltX: 0,
    tiltY: 0,
    hoverMix: 0,
    sheenAlpha: 0,
  };
}

/**
 * Triggers a graceful reversed (inward-pulling) liquid impulse when cursor enters.
 */
export function triggerFluidEnter(
  state: FluidPortraitState,
  normX: number,
  normY: number
): void {
  const nx = clamp(normX, 0, 1);
  const ny = clamp(normY, 0, 1);
  state.hovered = true;
  state.active = true;
  state.pointerX = nx;
  state.pointerY = ny;

  // Reversed negative displacement wave impulse that smoothly pulls inward then settles
  state.targetScale = -19.5;
  state.scaleVel = -46;

  // Bias initial wave field slightly away from the entry edge for counter-flow feel
  const dxFromCenter = nx - 0.5;
  const dyFromCenter = ny - 0.5;
  state.targetOffsetX = clamp(-dxFromCenter * 34, -FLUID_MAX_OFFSET, FLUID_MAX_OFFSET);
  state.targetOffsetY = clamp(-dyFromCenter * 28, -FLUID_MAX_OFFSET, FLUID_MAX_OFFSET);

  // Subtle initial optical prism kiss along entry vector
  const len = Math.hypot(dxFromCenter, dyFromCenter) || 1;
  state.targetChromaX = clamp((-dxFromCenter / len) * 1.85, -FLUID_MAX_CHROMA, FLUID_MAX_CHROMA);
  state.targetChromaY = clamp((-dyFromCenter / len) * 1.15, -FLUID_MAX_CHROMA, FLUID_MAX_CHROMA);
}

/**
 * Feeds pointer motion (pixel delta + normalized coordinates) into the reversed fluid field.
 */
export function applyFluidPointerMove(
  state: FluidPortraitState,
  normX: number,
  normY: number,
  dxPx: number,
  dyPx: number
): void {
  const nx = clamp(normX, 0, 1);
  const ny = clamp(normY, 0, 1);
  state.hovered = true;
  state.active = true;
  state.pointerX = nx;
  state.pointerY = ny;

  const speed = Math.min(48, Math.hypot(dxPx, dyPx));
  if (speed > 0.25) {
    // Reversed polarity liquid pull proportional to sweep speed
    const impulse = Math.min(FLUID_MAX_SCALE, 4.5 + speed * 0.52);
    // Keep reversed negative bias while letting brisk vertical flicks modulate polarity softly
    const sign = dxPx * 0.35 + dyPx * 0.65 > 18 ? 0.55 : -1;
    const desired = clamp(impulse * sign, -FLUID_MAX_SCALE, FLUID_MAX_SCALE * 0.65);
    if (Math.abs(desired) > Math.abs(state.targetScale) * 0.85) {
      state.targetScale = state.targetScale * 0.35 + desired * 0.65;
    }

    // Counter-directional wave glide (opposite pointer travel + elastic anchor around center)
    const nextOffX = state.targetOffsetX - dxPx * 0.38;
    const nextOffY = state.targetOffsetY - dyPx * 0.32;
    state.targetOffsetX = clamp(nextOffX, -FLUID_MAX_OFFSET, FLUID_MAX_OFFSET);
    state.targetOffsetY = clamp(nextOffY, -FLUID_MAX_OFFSET, FLUID_MAX_OFFSET);

    // Subtle velocity-coupled prismatic refraction split
    state.targetChromaX = clamp(
      state.targetChromaX * 0.45 - dxPx * 0.085,
      -FLUID_MAX_CHROMA,
      FLUID_MAX_CHROMA
    );
    state.targetChromaY = clamp(
      state.targetChromaY * 0.45 - dyPx * 0.06,
      -FLUID_MAX_CHROMA,
      FLUID_MAX_CHROMA
    );
  }
}

/**
 * Releases hover so wave, chroma, tilt, zoom, and sheen ease seamlessly back to zero.
 */
export function triggerFluidLeave(state: FluidPortraitState): void {
  state.hovered = false;
  // Gentle reverse release echo so exit feels liquid rather than abruptly cut off
  state.targetScale = Math.abs(state.scale) > 2 ? -state.scale * 0.22 : 0;
  state.targetOffsetX = 0;
  state.targetOffsetY = 0;
  state.targetChromaX = 0;
  state.targetChromaY = 0;
}

/**
 * Advances all coupled springs by `rawDt` seconds (in-place, zero GC).
 * Returns true while animation should continue running, false once fully at rest.
 */
export function stepFluidState(state: FluidPortraitState, rawDt: number): boolean {
  const dt = clamp(rawDt, 0.001, 0.032);

  // Subtle slow breathing phase while hovered
  if (state.hovered) {
    state.breathPhase += dt * 1.45;
  }

  // Decay ripple target smoothly toward a whisper-soft ambient silk drift (or 0 when unhovered)
  const decayWave = Math.pow(state.hovered ? 0.91 : 0.84, dt * 60);
  state.targetScale *= decayWave;

  const ambientBreath = state.hovered ? Math.sin(state.breathPhase) * 1.15 : 0;
  const effectiveTargetScale = state.targetScale + ambientBreath;

  // Damped harmonic spring for liquid displacement
  const force = (effectiveTargetScale - state.scale) * FLUID_WAVE_TENSION;
  state.scaleVel += (force - state.scaleVel * FLUID_WAVE_FRICTION) * dt;
  state.scale += state.scaleVel * dt;
  state.scale = clamp(state.scale, -FLUID_MAX_SCALE * 1.15, FLUID_MAX_SCALE * 1.15);

  // Elastic recentering of target wave offset so it never stays pinned to a bound
  const offsetTargetDecay = Math.pow(state.hovered ? 0.965 : 0.88, dt * 60);
  state.targetOffsetX *= offsetTargetDecay;
  state.targetOffsetY *= offsetTargetDecay;

  const breathOffX = state.hovered ? Math.cos(state.breathPhase * 0.7) * 3.2 : 0;
  const breathOffY = state.hovered ? Math.sin(state.breathPhase * 0.55) * 3.8 : 0;

  const offsetLerp = 1 - Math.exp(-7.5 * dt);
  state.offsetX += (clamp(state.targetOffsetX + breathOffX, -FLUID_MAX_OFFSET, FLUID_MAX_OFFSET) - state.offsetX) * offsetLerp;
  state.offsetY += (clamp(state.targetOffsetY + breathOffY, -FLUID_MAX_OFFSET, FLUID_MAX_OFFSET) - state.offsetY) * offsetLerp;

  // Crisp decay for chromatic split so still hovers stay razor-sharp
  const chromaDecay = Math.pow(0.84, dt * 60);
  state.targetChromaX *= chromaDecay;
  state.targetChromaY *= chromaDecay;

  const chromaLerp = 1 - Math.exp(-12 * dt);
  state.chromaX += (state.targetChromaX - state.chromaX) * chromaLerp;
  state.chromaY += (state.targetChromaY - state.chromaY) * chromaLerp;

  // Smooth 3D tilt & magnetic presence
  const goalTiltX = state.hovered ? (state.pointerX - 0.5) * 2 : 0;
  const goalTiltY = state.hovered ? (state.pointerY - 0.5) * 2 : 0;
  const tiltLerp = 1 - Math.exp(-(state.hovered ? 6.5 : 5.2) * dt);
  state.tiltX += (goalTiltX - state.tiltX) * tiltLerp;
  state.tiltY += (goalTiltY - state.tiltY) * tiltLerp;

  const goalMix = state.hovered ? 1 : 0;
  const mixLerp = 1 - Math.exp(-(state.hovered ? 6.2 : 4.8) * dt);
  state.hoverMix += (goalMix - state.hoverMix) * mixLerp;

  const motionEnergy = clamp(
    (Math.abs(state.scale) / 22) * 0.45 + (Math.hypot(state.chromaX, state.chromaY) / 2.6) * 0.55,
    0,
    1
  );
  const goalSheen = state.hovered ? clamp(0.46 + motionEnergy * 0.42, 0, 0.88) : 0;
  state.sheenAlpha += (goalSheen - state.sheenAlpha) * (1 - Math.exp(-8 * dt));

  // Snap & stop loop cleanly when completely settled and not hovered
  const isAtRest =
    !state.hovered &&
    Math.abs(state.scale) < 0.06 &&
    Math.abs(state.scaleVel) < 0.1 &&
    Math.abs(state.targetScale) < 0.06 &&
    Math.abs(state.chromaX) < 0.03 &&
    Math.abs(state.chromaY) < 0.03 &&
    Math.abs(state.offsetX) < 0.08 &&
    Math.abs(state.offsetY) < 0.08 &&
    Math.abs(state.tiltX) < 0.004 &&
    Math.abs(state.tiltY) < 0.004 &&
    state.hoverMix < 0.004 &&
    state.sheenAlpha < 0.004;

  if (isAtRest) {
    state.active = false;
    state.scale = 0;
    state.scaleVel = 0;
    state.targetScale = 0;
    state.offsetX = 0;
    state.offsetY = 0;
    state.targetOffsetX = 0;
    state.targetOffsetY = 0;
    state.chromaX = 0;
    state.chromaY = 0;
    state.targetChromaX = 0;
    state.targetChromaY = 0;
    state.tiltX = 0;
    state.tiltY = 0;
    state.hoverMix = 0;
    state.sheenAlpha = 0;
    return false;
  }

  state.active = true;
  return true;
}

/**
 * Derives exact SVG filter attributes and GPU CSS transforms from current physics state.
 */
export function computeFluidVisualParams(state: FluidPortraitState): FluidVisualParams {
  const dispScale = Math.abs(state.scale) < 0.05 ? 0 : state.scale;
  const chromaRx = Math.abs(state.chromaX) < 0.03 ? 0 : state.chromaX;
  const chromaRy = Math.abs(state.chromaY) < 0.03 ? 0 : state.chromaY;
  const filterActive =
    Math.abs(dispScale) >= 0.05 ||
    Math.abs(chromaRx) >= 0.03 ||
    Math.abs(chromaRy) >= 0.03;

  // Reversed subtle magnetic shift & sculptural tilt
  const rotateYDeg = state.tiltX * FLUID_MAX_TILT_Y_DEG;
  const rotateXDeg = -state.tiltY * FLUID_MAX_TILT_X_DEG;
  const translateXPx = -state.tiltX * FLUID_MAX_SHIFT_X_PX;
  const translateYPx = -state.tiltY * FLUID_MAX_SHIFT_Y_PX;
  const zoom = 1 + (FLUID_HOVER_ZOOM - 1) * state.hoverMix;

  const brightness = 1 + 0.025 * state.hoverMix;
  const contrast = 1 + 0.035 * state.hoverMix;

  const hasTransform =
    state.hoverMix > 0.003 ||
    Math.abs(rotateXDeg) > 0.01 ||
    Math.abs(rotateYDeg) > 0.01 ||
    Math.abs(translateXPx) > 0.02 ||
    Math.abs(translateYPx) > 0.02;

  const transformCss = hasTransform
    ? `perspective(1100px) translate3d(${translateXPx.toFixed(2)}px, ${translateYPx.toFixed(2)}px, 0) rotateX(${rotateXDeg.toFixed(2)}deg) rotateY(${rotateYDeg.toFixed(2)}deg) scale(${zoom.toFixed(4)})`
    : '';

  return {
    filterActive,
    dispScale,
    offsetX: clamp(state.offsetX, -FLUID_MAX_OFFSET, FLUID_MAX_OFFSET),
    offsetY: clamp(state.offsetY, -FLUID_MAX_OFFSET, FLUID_MAX_OFFSET),
    chromaRx,
    chromaRy,
    chromaBx: -chromaRx,
    chromaBy: -chromaRy,
    rotateXDeg,
    rotateYDeg,
    translateXPx,
    translateYPx,
    zoom,
    brightness,
    contrast,
    sheenXPercent: clamp(state.pointerX * 100, 0, 100),
    sheenYPercent: clamp(state.pointerY * 100, 0, 100),
    sheenOpacity: clamp(state.sheenAlpha, 0, 0.88),
    transformCss,
  };
}

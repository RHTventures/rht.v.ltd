export interface LaptopPose {
  /** Normalized clamped scroll progress [0..1] */
  progress: number;
  /** Lid opening angle in radians from closed (0 = flat closed on deck, ~1.86 rad = ~106.5 deg open) */
  lidOpenRad: number;
  /** Lid rotation around local X axis in Three.js (-Math.PI/2 = closed flat forward, 0 = vertical, +0.26 = angled back) */
  lidRotationX: number;
  /** Camera position in world space */
  cameraPos: [number, number, number];
  /** Camera look-at target in world space */
  cameraTarget: [number, number, number];
  /** Subtle chassis presentation pitch/yaw as laptop opens */
  chassisYawRad: number;
  chassisPitchRad: number;
  /** Screen brightness & spill intensity [0..1] */
  screenBrightness: number;
  /** Scroll cue opacity [0..1] */
  cueOpacity: number;
}

export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/**
 * Pure kinematic solver mapping scroll progress [0..1] to the 3D laptop hinge angle,
 * camera framing, chassis presentation tilt, and OLED screen illumination.
 *
 * Lid coordinate convention:
 * - Hinge lies along the rear edge of the base deck (Z = -deckDepth / 2).
 * - At lidRotationX = +Math.PI / 2, the lid lies flat forward over the keyboard (closed).
 * - At lidRotationX = 0, the lid stands straight up at 90 degrees.
 * - At lidRotationX = -0.26 rad (~-15 deg), the lid reclines to a natural 105 deg ergonomic angle.
 */
export function computeLaptopPose(rawProgress: number): LaptopPose {
  const progress = clamp(rawProgress, 0, 1);

  // Opening completes smoothly by ~78% of the scroll runway, holding a crisp hero view at the end
  const openT = easeInOutCubic(clamp(progress / 0.78, 0, 1));
  const camT = easeOutCubic(clamp(progress / 0.85, 0, 1));

  // Closed = 0.05 rad (~3 deg hairline crack), Open = 1.84 rad (~105.4 deg ergonomic angle)
  const lidOpenRad = lerp(0.05, 1.84, openT);
  const lidRotationX = Math.PI / 2 - lidOpenRad;

  // Camera glides from a dramatic low 3/4 establishing hero angle to a clean, centered display showcase
  const cameraPos: [number, number, number] = [
    lerp(1.68, 0.0, camT),
    lerp(1.92, 1.56, camT),
    lerp(4.78, 4.62, camT),
  ];

  const cameraTarget: [number, number, number] = [
    0,
    lerp(0.24, 0.92, camT),
    lerp(0.02, -0.22, camT),
  ];

  // Subtle horizontal yaw sweeps from angled 3/4 closed profile to square front presentation
  const chassisYawRad = lerp(-0.24, 0.0, camT);
  const chassisPitchRad = lerp(0.06, 0.0, camT);

  // Screen illuminates gracefully once the lid cracks open past ~12%
  const screenBrightness = easeOutCubic(clamp((openT - 0.08) / 0.52, 0, 1));

  // Scroll cue fades away right as opening begins
  const cueOpacity = clamp(1 - progress / 0.14, 0, 1);

  return {
    progress,
    lidOpenRad,
    lidRotationX,
    cameraPos,
    cameraTarget,
    chassisYawRad,
    chassisPitchRad,
    screenBrightness,
    cueOpacity,
  };
}

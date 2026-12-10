import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HEX_SHIELD_STATIONS,
  ORBIT_IDLE_RESET_SEC,
  RHT_MONOGRAM_CONTOURS,
  applyOrbitDragDelta,
  buildFacetedHexShieldMeshData,
  buildOuterVChevronMeshData,
  computeContourBounds,
  computeLumeaOrbitRingSpecs,
  computeRhtLogoPose,
  createInitialOrbitDragState,
  hexToLinearRgb,
  projectOrbitRingVerticalBounds,
  resetOrbitStateToDefault,
  shouldAutoResetOrbit,
  signedPolygonArea,
} from './rhtLogoGeometry';

test('double-sided faceted hexagonal shield builds symmetric sleek front/back manifold triangles', () => {
  const shield = buildFacetedHexShieldMeshData(HEX_SHIELD_STATIONS);
  assert.ok(shield.triangleCount >= 140, `expected >= 140 double-sided triangles, got ${shield.triangleCount}`);
  assert.equal(shield.positions.length, shield.triangleCount * 9);
  assert.equal(shield.normals.length, shield.triangleCount * 9);
  assert.equal(shield.colors.length, shield.triangleCount * 9);

  // Exact horizontal (X) and front-to-back (Z) symmetry for 360° inspection
  assert.ok(Math.abs(shield.bounds.minX + shield.bounds.maxX) < 0.02);
  assert.ok(Math.abs(shield.bounds.minZ + shield.bounds.maxZ) < 0.005, 'expected symmetric double-sided Z profile');
  // Sleek profile depth (around 0.33 total thickness)
  assert.ok(shield.bounds.maxZ >= 0.15 && shield.bounds.maxZ <= 0.20);
  // Strictly excludes bottom "VENTURES" wordmark
  assert.ok(shield.bounds.minY >= -1.05);
});

test('double-sided outer dual-tone V chevron wings meet cleanly at bottom dagger apex with symmetric Z crests', () => {
  const { leftWing, rightWing } = buildOuterVChevronMeshData();
  assert.ok(leftWing.triangleCount >= 28);
  assert.ok(rightWing.triangleCount >= 28);

  assert.ok(leftWing.bounds.maxX <= 1e-6);
  assert.ok(rightWing.bounds.minX >= -1e-6);
  assert.ok(Math.abs(leftWing.bounds.minZ + leftWing.bounds.maxZ) < 0.005);
  assert.ok(Math.abs(rightWing.bounds.minZ + rightWing.bounds.maxZ) < 0.005);

  assert.ok(Math.abs(leftWing.bounds.minY - rightWing.bounds.minY) < 1e-4);
  assert.ok(leftWing.bounds.minY < -1.10 && leftWing.bounds.minY > -1.20);
});

test('RHT monogram and inner titanium bezel contours have proper winding and clean cavity clearance', () => {
  assert.ok(signedPolygonArea(RHT_MONOGRAM_CONTOURS.rWithInnerVOuter) > 0.25);
  assert.ok(signedPolygonArea(RHT_MONOGRAM_CONTOURS.rCounterHole) < -0.02);
  assert.ok(signedPolygonArea(RHT_MONOGRAM_CONTOURS.hLetter) > 0.15);
  assert.ok(signedPolygonArea(RHT_MONOGRAM_CONTOURS.tLetter) > 0.12);
  assert.ok(signedPolygonArea(RHT_MONOGRAM_CONTOURS.innerCoreBackplate) > 2.0);
  assert.ok(signedPolygonArea(RHT_MONOGRAM_CONTOURS.innerBezelOuter) > 2.0);
  assert.ok(signedPolygonArea(RHT_MONOGRAM_CONTOURS.innerBezelHole) < -1.8);

  const rBounds = computeContourBounds(RHT_MONOGRAM_CONTOURS.rWithInnerVOuter);
  const hBounds = computeContourBounds(RHT_MONOGRAM_CONTOURS.hLetter);
  const tBounds = computeContourBounds(RHT_MONOGRAM_CONTOURS.tLetter);

  assert.ok(tBounds.minX - hBounds.maxX >= 0.04);
  assert.ok(hBounds.minX > -0.19);
  assert.ok(rBounds.minY > -0.75 && rBounds.minY < -0.66);
  assert.ok(rBounds.minX > -0.86 && tBounds.maxX < 0.86);
});

test('cursor-hold drag supports unbounded 360+ degree horizontal rotation and decays smoothly on release', () => {
  let orbit = createInitialOrbitDragState();

  // Simulate dragging across 640px horizontally (> 2*PI = full 360° spin!)
  for (let i = 0; i < 32; i++) {
    orbit = applyOrbitDragDelta(orbit, 20, 4, 0.016);
  }
  assert.equal(orbit.isDragging, true);
  assert.ok(orbit.targetSpinYaw > Math.PI * 2, `expected full 360°+ yaw rotation, got ${orbit.targetSpinYaw}`);
  assert.ok(orbit.targetSpinPitch <= 1.18 && orbit.targetSpinPitch >= -1.18);
  assert.ok(orbit.velYaw > 2, 'dragging should build angular momentum for silky release coast');

  // Release pointer and advance several frames: momentum coasts smoothly and decays
  orbit = { ...orbit, isDragging: false };
  const releaseYaw = orbit.targetSpinYaw;
  let pose = computeRhtLogoPose({
    elapsedSec: 1.0,
    dtSec: 0.016,
    pointerX: 0,
    pointerY: 0,
    viewportWidth: 1440,
    viewportHeight: 900,
    centerOffsetX: 0,
    prefersReducedMotion: false,
    currentYaw: 0,
    currentPitch: 0,
    currentRoll: 0,
    currentFloatY: 0,
    orbit,
  });

  for (let f = 0; f < 40; f++) {
    pose = computeRhtLogoPose({
      elapsedSec: 1.0 + f * 0.016,
      dtSec: 0.016,
      pointerX: 0,
      pointerY: 0,
      viewportWidth: 1440,
      viewportHeight: 900,
      centerOffsetX: 0,
      prefersReducedMotion: false,
      currentYaw: pose.yaw,
      currentPitch: pose.pitch,
      currentRoll: pose.roll,
      currentFloatY: pose.floatY,
      orbit: pose.nextOrbit,
    });
  }

  assert.ok(pose.nextOrbit.targetSpinYaw > releaseYaw, 'momentum should coast emblem slightly past release');
  assert.ok(pose.nextOrbit.velYaw < orbit.velYaw * 0.25, 'velocity should decay smoothly via viscous damping');
});

test('computeRhtLogoPose preserves commanding desktop/mobile framing and reduced motion behavior', () => {
  const desktop = computeRhtLogoPose({
    elapsedSec: 2.0,
    dtSec: 0.016,
    pointerX: 0.4,
    pointerY: -0.2,
    viewportWidth: 1440,
    viewportHeight: 900,
    centerOffsetX: 0,
    prefersReducedMotion: false,
    currentYaw: 0,
    currentPitch: 0,
    currentRoll: 0,
    currentFloatY: 0,
    orbit: createInitialOrbitDragState(),
  });
  assert.equal(desktop.anchorX, 0);
  assert.ok(desktop.scale >= 1.04 && desktop.scale <= 1.18);

  const mobile = computeRhtLogoPose({
    elapsedSec: 2.0,
    dtSec: 0.016,
    pointerX: 0,
    pointerY: 0,
    viewportWidth: 390,
    viewportHeight: 844,
    centerOffsetX: 0,
    prefersReducedMotion: false,
    currentYaw: 0,
    currentPitch: 0,
    currentRoll: 0,
    currentFloatY: 0,
    orbit: createInitialOrbitDragState(),
  });
  assert.equal(mobile.anchorX, 0);
  assert.ok(mobile.scale >= 0.54 && mobile.scale <= 0.65, `mobile emblem should leave generous side margins, got ${mobile.scale}`);
  assert.ok(mobile.scale < desktop.scale);
});

test('hexToLinearRgb converts sRGB hex values accurately into [0, 1] linear space', () => {
  assert.deepEqual(hexToLinearRgb('#ffffff'), [1, 1, 1]);
  assert.deepEqual(hexToLinearRgb('#000000'), [0, 0, 0]);
  const midGray = hexToLinearRgb('#808080');
  assert.ok(midGray[0] > 0.20 && midGray[0] < 0.23);
});

test('3D logo auto-resets cleanly to default orientation after 3 seconds of inactivity', () => {
  assert.equal(ORBIT_IDLE_RESET_SEC, 3.0);

  let orbit = createInitialOrbitDragState();
  for (let i = 0; i < 12; i++) {
    orbit = applyOrbitDragDelta(orbit, 24, 6, 0.016);
  }
  assert.equal(shouldAutoResetOrbit(orbit, 5.0), false);

  const released = { ...orbit, isDragging: false };
  assert.equal(shouldAutoResetOrbit(released, 2.95), false);
  assert.equal(shouldAutoResetOrbit(released, 3.0), true);

  const reset = resetOrbitStateToDefault(released);
  assert.equal(reset.isDragging, false);
  assert.equal(reset.targetSpinPitch, 0);
  assert.equal(reset.velYaw, 0);
  assert.equal(reset.velPitch, 0);
  const yawRem = Math.abs(reset.targetSpinYaw - Math.round(reset.targetSpinYaw / (Math.PI * 2)) * Math.PI * 2);
  assert.ok(yawRem < 1e-9, 'reset yaw should align cleanly to 0° modulo 360°');
  assert.equal(shouldAutoResetOrbit(reset, 4.0), false);
});

test('computeRhtLogoPose straightens yaw, pitch, roll, and floatY dead front-facing once idle >= 3s', () => {
  let orbit = createInitialOrbitDragState();
  for (let i = 0; i < 16; i++) {
    orbit = applyOrbitDragDelta(orbit, 22, 9, 0.016);
  }
  orbit = { ...orbit, isDragging: false };

  let pose = computeRhtLogoPose({
    elapsedSec: 4.0,
    dtSec: 0.016,
    pointerX: 0.65,
    pointerY: -0.4,
    viewportWidth: 1440,
    viewportHeight: 900,
    centerOffsetX: 0,
    prefersReducedMotion: false,
    currentYaw: 1.8,
    currentPitch: 0.45,
    currentRoll: 0.05,
    currentFloatY: 0.04,
    orbit,
    idleSec: 1.2,
  });
  assert.ok(Math.abs(pose.pitch) > 0.2);

  for (let f = 0; f < 140; f++) {
    pose = computeRhtLogoPose({
      elapsedSec: 5.0 + f * 0.016,
      dtSec: 0.016,
      pointerX: 0.65,
      pointerY: -0.4,
      viewportWidth: 1440,
      viewportHeight: 900,
      centerOffsetX: 0,
      prefersReducedMotion: false,
      currentYaw: pose.yaw,
      currentPitch: pose.pitch,
      currentRoll: pose.roll,
      currentFloatY: pose.floatY,
      orbit: pose.nextOrbit,
      idleSec: 3.1 + f * 0.016,
    });
  }

  const twoPi = Math.PI * 2;
  const yawMod = Math.abs(pose.yaw - Math.round(pose.yaw / twoPi) * twoPi);
  assert.ok(yawMod < 0.01, `expected straight front-facing yaw mod 360°, got ${yawMod} rad`);
  assert.ok(Math.abs(pose.pitch) < 0.01, `expected level pitch 0, got ${pose.pitch} rad`);
  assert.ok(Math.abs(pose.roll) < 0.005, `expected straight roll 0, got ${pose.roll} rad`);
  assert.ok(Math.abs(pose.floatY) < 0.005, `expected centered floatY 0, got ${pose.floatY}`);
  assert.equal(pose.anchorX, 0);
});

test('twin counter-tilted architectural orbit rings frame the 3D RHT logo cleanly without viewport clipping', () => {
  const desktop = computeLumeaOrbitRingSpecs(1440 / 900);
  const upperProj = projectOrbitRingVerticalBounds(desktop.upper, 7.45, 1.12);
  const lowerProj = projectOrbitRingVerticalBounds(desktop.lower, 7.45, 1.12);

  // Camera fov=33°, z=7.45 -> vertical frustum half-height is ~2.207; keep both rings well inside with headroom
  assert.ok(upperProj.maxAbsYProj < 2.0, `upper ring clipped too high: ${upperProj.maxAbsYProj}`);
  assert.ok(lowerProj.maxAbsYProj < 2.0, `lower ring clipped too low: ${lowerProj.maxAbsYProj}`);

  // Wide open 3D elliptical aperture
  assert.ok(upperProj.aperture > 1.4, `upper ring aperture too narrow: ${upperProj.aperture}`);
  assert.ok(lowerProj.aperture > 1.4, `lower ring aperture too narrow: ${lowerProj.aperture}`);

  // Front arcs frame cleanly above and below the RHT monogram corridor
  assert.ok(upperProj.frontYProj > 1.45, `upper front arc should crown above shield: ${upperProj.frontYProj}`);
  assert.ok(lowerProj.frontYProj < -1.45, `lower front arc should cradle below shield: ${lowerProj.frontYProj}`);

  // Counter-tilted opposing architectural dihedral angles
  assert.ok(desktop.upper.rotY > 0 && desktop.lower.rotY < 0);
  assert.ok(desktop.upper.rotZ < 0 && desktop.lower.rotZ > 0);

  // Sleek core filament sits well inside soft volumetric bloom sheath
  assert.ok(desktop.upper.coreTubeRadius < desktop.upper.auraTubeRadius * 0.3);
  assert.ok(desktop.lower.coreTubeRadius < desktop.lower.auraTubeRadius * 0.3);

  const mobile = computeLumeaOrbitRingSpecs(390 / 844);
  assert.ok(mobile.upper.responsiveScale < desktop.upper.responsiveScale);
});

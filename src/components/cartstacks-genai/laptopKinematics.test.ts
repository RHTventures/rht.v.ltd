import test from 'node:test';
import assert from 'node:assert/strict';
import { computeLaptopPose, clamp, easeOutCubic } from './laptopKinematics';

test('clamp handles bounds and NaN safely', () => {
  assert.equal(clamp(-0.5, 0, 1), 0);
  assert.equal(clamp(1.7, 0, 1), 1);
  assert.equal(clamp(0.4, 0, 1), 0.4);
  assert.equal(clamp(Number.NaN, 0, 1), 0);
});

test('laptop starts nearly closed at progress 0 and opens smoothly to ~105 deg at progress 1', () => {
  const closed = computeLaptopPose(0);
  const mid = computeLaptopPose(0.4);
  const open = computeLaptopPose(1);

  // Closed lid lies almost flat (angle close to 0, rotationX close to +PI/2)
  assert.ok(closed.lidOpenRad < 0.1, 'lid should start nearly closed');
  assert.ok(closed.lidRotationX > 1.45, 'closed lidRotationX should be near +PI/2');
  assert.equal(closed.screenBrightness, 0);
  assert.equal(closed.cueOpacity, 1);

  // Monotonic opening progression
  assert.ok(mid.lidOpenRad > closed.lidOpenRad);
  assert.ok(open.lidOpenRad > mid.lidOpenRad);

  // Fully open ergonomic viewing angle (~105 deg = ~1.84 rad, reclined past vertical)
  assert.ok(open.lidOpenRad > 1.75 && open.lidOpenRad < 1.95);
  assert.ok(open.lidRotationX < 0, 'open lid should recline slightly past 90 deg');
  assert.equal(open.screenBrightness, 1);
  assert.equal(open.cueOpacity, 0);
  assert.equal(open.chassisYawRad, 0);
});

test('camera glides from 3/4 establishing view to centered display framing', () => {
  const closed = computeLaptopPose(0);
  const open = computeLaptopPose(1);

  assert.ok(closed.cameraPos[0] > 1.0, 'closed camera starts offset for 3/4 silhouette');
  assert.equal(open.cameraPos[0], 0, 'open camera centers horizontally on the display');
  assert.ok(
    open.cameraTarget[1] > closed.cameraTarget[1],
    'open camera target elevates toward the screen center',
  );
  assert.ok(easeOutCubic(0.5) > 0.5);
});

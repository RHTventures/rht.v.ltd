import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FLUID_MAX_CHROMA,
  FLUID_MAX_OFFSET,
  FLUID_MAX_SCALE,
  applyFluidPointerMove,
  computeFluidVisualParams,
  createInitialFluidState,
  stepFluidState,
  triggerFluidEnter,
  triggerFluidLeave,
} from './fluidPortraitPhysics';

test('initial state is completely calm and native', () => {
  const s = createInitialFluidState();
  const v = computeFluidVisualParams(s);
  assert.equal(s.active, false);
  assert.equal(v.filterActive, false);
  assert.equal(v.dispScale, 0);
  assert.equal(v.transformCss, '');
  assert.equal(v.sheenOpacity, 0);
});

test('hover enter fires a reversed inward liquid impulse that softens cleanly while held', () => {
  const s = createInitialFluidState();
  triggerFluidEnter(s, 0.72, 0.35);
  assert.equal(s.active, true);
  assert.equal(s.hovered, true);

  let minScale = 0;
  for (let i = 0; i < 18; i++) {
    stepFluidState(s, 0.016);
    if (s.scale < minScale) minScale = s.scale;
  }
  assert.ok(minScale < -10, `expected reversed negative liquid peak, got ${minScale}`);

  // Holding still for ~1.8s damps back to gentle whisper-soft ambient breathing
  for (let i = 0; i < 110; i++) {
    stepFluidState(s, 0.016);
  }
  const held = computeFluidVisualParams(s);
  assert.ok(Math.abs(held.dispScale) < 2.2, `expected calm ambient wave, got ${held.dispScale}`);
  assert.ok(Math.abs(held.chromaRx) < 0.12, `expected chroma split to settle, got ${held.chromaRx}`);
  assert.ok(held.zoom > 1.015, 'expected subtle hover elevation zoom to remain');
  assert.ok(held.sheenOpacity > 0.3, 'expected specular sheen to remain visible while hovered');
});

test('fast cursor sweeps keep wave offsets, displacement, and chromatic split strictly bounded', () => {
  const s = createInitialFluidState();
  triggerFluidEnter(s, 0.2, 0.5);

  for (let i = 0; i < 25; i++) {
    applyFluidPointerMove(s, Math.min(1, 0.2 + i * 0.03), 0.5, 42, -18);
    stepFluidState(s, 0.016);
    const v = computeFluidVisualParams(s);
    assert.ok(Math.abs(v.offsetX) <= FLUID_MAX_OFFSET + 0.01, `offsetX overflow: ${v.offsetX}`);
    assert.ok(Math.abs(v.offsetY) <= FLUID_MAX_OFFSET + 0.01, `offsetY overflow: ${v.offsetY}`);
    assert.ok(Math.abs(v.chromaRx) <= FLUID_MAX_CHROMA + 0.01, `chromaRx overflow: ${v.chromaRx}`);
    assert.ok(Math.abs(v.dispScale) <= FLUID_MAX_SCALE * 1.16, `dispScale overflow: ${v.dispScale}`);
  }

  // Sweeping right should push counter-flow offsetX negative
  assert.ok(s.offsetX < -2, `expected counter-directional negative offsetX, got ${s.offsetX}`);
  // Sweeping right should oppose chromaR negative (chromaB positive)
  const v = computeFluidVisualParams(s);
  assert.equal(v.chromaBx, -v.chromaRx);
  assert.equal(v.chromaBy, -v.chromaRy);
});

test('pointer leave smoothly settles all springs to exact rest and stops animation loop', () => {
  const s = createInitialFluidState();
  triggerFluidEnter(s, 0.85, 0.25);
  for (let i = 0; i < 12; i++) {
    applyFluidPointerMove(s, 0.85, 0.25, -24, 16);
    stepFluidState(s, 0.016);
  }
  triggerFluidLeave(s);

  let running = true;
  for (let i = 0; i < 220; i++) {
    running = stepFluidState(s, 0.016);
    if (!running) break;
  }
  assert.equal(running, false, 'expected animation loop to stop cleanly after pointer leave');
  const v = computeFluidVisualParams(s);
  assert.equal(s.active, false);
  assert.equal(v.filterActive, false);
  assert.equal(v.dispScale, 0);
  assert.equal(v.transformCss, '');
  assert.equal(v.sheenOpacity, 0);
});

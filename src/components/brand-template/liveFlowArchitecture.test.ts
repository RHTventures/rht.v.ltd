import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIVE_FLOW_PHASE_COUNT,
  RHTRADE_LIVE_FLOW,
  getLiveFlowPhaseState,
  getNextLiveFlowPhase,
} from './liveFlowArchitecture';

test('live flow architecture matches the 3-tier reference structure', () => {
  assert.equal(RHTRADE_LIVE_FLOW.enterprise.title, 'RHTrade — Global Trade Enterprise');
  assert.equal(RHTRADE_LIVE_FLOW.enterprise.subtitle, 'Central corporate management');
  assert.equal(RHTRADE_LIVE_FLOW.pillars.length, 4);
  assert.deepEqual(
    RHTRADE_LIVE_FLOW.pillars.map((p) => p.title),
    ['Export & Import', 'Sourcing', 'Distribution', 'AI & Digital']
  );
  assert.equal(RHTRADE_LIVE_FLOW.ecosystem.title, 'Unified Global Business Ecosystem');
});

test('phase state activates enterprise, pillars with top arrow, and ecosystem with bottom arrow', () => {
  assert.deepEqual(getLiveFlowPhaseState(0), {
    activeNodeId: 'rhtrade-enterprise',
    topArrowActive: false,
    bottomArrowActive: false,
  });

  assert.deepEqual(getLiveFlowPhaseState(1), {
    activeNodeId: 'export-import',
    topArrowActive: true,
    bottomArrowActive: false,
  });

  assert.deepEqual(getLiveFlowPhaseState(4), {
    activeNodeId: 'ai-digital',
    topArrowActive: true,
    bottomArrowActive: false,
  });

  assert.deepEqual(getLiveFlowPhaseState(5), {
    activeNodeId: 'unified-ecosystem',
    topArrowActive: false,
    bottomArrowActive: true,
  });
});

test('phase cycling wraps cleanly and handles out-of-range indices', () => {
  assert.equal(getNextLiveFlowPhase(0), 1);
  assert.equal(getNextLiveFlowPhase(LIVE_FLOW_PHASE_COUNT - 1), 0);
  assert.equal(getLiveFlowPhaseState(-1).activeNodeId, 'unified-ecosystem');
  assert.equal(getLiveFlowPhaseState(6).activeNodeId, 'rhtrade-enterprise');
});

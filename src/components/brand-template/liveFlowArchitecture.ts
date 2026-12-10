export interface LiveFlowNode {
  id: string;
  title: string;
  subtitle: string;
  tier: 'enterprise' | 'pillar' | 'ecosystem';
}

export interface LiveFlowArchitecture {
  enterprise: LiveFlowNode;
  pillars: readonly [LiveFlowNode, LiveFlowNode, LiveFlowNode, LiveFlowNode];
  ecosystem: LiveFlowNode;
}

export const RHTRADE_LIVE_FLOW: LiveFlowArchitecture = {
  enterprise: {
    id: 'rhtrade-enterprise',
    title: 'RHTrade — Global Trade Enterprise',
    subtitle: 'Central corporate management',
    tier: 'enterprise',
  },
  pillars: [
    {
      id: 'export-import',
      title: 'Export & Import',
      subtitle: 'Product trading',
      tier: 'pillar',
    },
    {
      id: 'sourcing',
      title: 'Sourcing',
      subtitle: 'Supplier network',
      tier: 'pillar',
    },
    {
      id: 'distribution',
      title: 'Distribution',
      subtitle: 'Market delivery',
      tier: 'pillar',
    },
    {
      id: 'ai-digital',
      title: 'AI & Digital',
      subtitle: 'Technology backbone',
      tier: 'pillar',
    },
  ],
  ecosystem: {
    id: 'unified-ecosystem',
    title: 'Unified Global Business Ecosystem',
    subtitle: 'Buyers • Suppliers • Manufacturers • Distributors • Partners',
    tier: 'ecosystem',
  },
};

export const LIVE_FLOW_PHASE_COUNT = 6;

export interface LiveFlowPhaseState {
  activeNodeId: string;
  topArrowActive: boolean;
  bottomArrowActive: boolean;
}

/**
 * Computes which node and vertical flow connectors are active for a given phase:
 * - Phase 0: Top enterprise management banner
 * - Phases 1..4: Each of the 4 core operational pillars (top arrow illuminated)
 * - Phase 5: Bottom unified global ecosystem banner (bottom arrow illuminated)
 */
export function getLiveFlowPhaseState(phaseIndex: number): LiveFlowPhaseState {
  const normalized =
    ((Math.trunc(phaseIndex) % LIVE_FLOW_PHASE_COUNT) + LIVE_FLOW_PHASE_COUNT) %
    LIVE_FLOW_PHASE_COUNT;

  if (normalized === 0) {
    return {
      activeNodeId: RHTRADE_LIVE_FLOW.enterprise.id,
      topArrowActive: false,
      bottomArrowActive: false,
    };
  }

  if (normalized >= 1 && normalized <= 4) {
    return {
      activeNodeId: RHTRADE_LIVE_FLOW.pillars[normalized - 1].id,
      topArrowActive: true,
      bottomArrowActive: false,
    };
  }

  return {
    activeNodeId: RHTRADE_LIVE_FLOW.ecosystem.id,
    topArrowActive: false,
    bottomArrowActive: true,
  };
}

export function getNextLiveFlowPhase(currentPhase: number): number {
  return (Math.trunc(currentPhase) + 1) % LIVE_FLOW_PHASE_COUNT;
}

import type {
  InfluenceCosts,
  RuleChangeNotice,
  TurnAction,
  TurnCategory,
  TurnLedger,
  TurnRuleSettings,
} from './types';

export const ALL_TURN_CATEGORIES: ReadonlyArray<TurnCategory> = [
  'kingdom',
  'religion',
  'language',
  'hero',
  'diplomacy',
  'codex',
  'era',
  'dangerZone',
];

export const TURN_CATEGORY_LABELS: Record<TurnCategory, string> = {
  kingdom: 'Kingdom',
  religion: 'Religion',
  language: 'Language',
  hero: 'Hero',
  diplomacy: 'Diplomacy / Trade',
  codex: 'Lore Codex',
  era: 'Chronicle Era',
  dangerZone: 'Danger Zone',
};

export const DEFAULT_INFLUENCE_COSTS: InfluenceCosts = {
  kingdom: 4,
  religion: 3,
  language: 3,
  era: 3,
  hero: 2,
  diplomacy: 2,
  dangerZone: 2,
  lawOrLeaderUpdate: 1,
  codex: 1,
};

export const DEFAULT_RULE_SETTINGS: TurnRuleSettings = {
  mode: 'advisory',
  influencePerTurn: 10,
  influenceCosts: { ...DEFAULT_INFLUENCE_COSTS },
};

export function createEmptyTurnLedger(): TurnLedger {
  return {
    creations: {
      kingdom: 0,
      religion: 0,
      language: 0,
      hero: 0,
      diplomacy: 0,
      codex: 0,
      era: 0,
      dangerZone: 0,
    },
    entityUpdates: {},
    influenceSpent: 0,
  };
}

export function getActionInfluenceCost(
  settings: TurnRuleSettings,
  action: TurnAction,
): number {
  if (action.type === 'create') {
    return Math.max(0, Math.round(settings.influenceCosts[action.category] ?? 1));
  }
  return Math.max(0, Math.round(settings.influenceCosts.lawOrLeaderUpdate ?? 1));
}

export interface ActionEvaluation {
  allowed: boolean;
  reason: string | null;
  cost: number;
  remainingInfluence: number;
  isAdvisoryWarning: boolean;
  currentCount: number;
  limit: number;
}

export function evaluateTurnAction(
  ledger: TurnLedger,
  settings: TurnRuleSettings,
  action: TurnAction,
): ActionEvaluation {
  const cost = getActionInfluenceCost(settings, action);
  const remainingInfluence = Math.max(0, settings.influencePerTurn - ledger.influenceSpent);
  const currentCount =
    action.type === 'create'
      ? ledger.creations[action.category] ?? 0
      : ledger.entityUpdates[action.entityId] ?? 0;
  const limit = 1;

  if (settings.mode === 'influence_points') {
    if (ledger.influenceSpent + cost > settings.influencePerTurn) {
      return {
        allowed: false,
        reason: `Requires ${cost} Influence, but only ${remainingInfluence} IP remain this turn.`,
        cost,
        remainingInfluence,
        isAdvisoryWarning: false,
        currentCount,
        limit,
      };
    }
    return {
      allowed: true,
      reason: null,
      cost,
      remainingInfluence: remainingInfluence - cost,
      isAdvisoryWarning: false,
      currentCount,
      limit,
    };
  }

  const exceedsOne = currentCount >= limit;

  if (settings.mode === 'hard_block' && exceedsOne) {
    const label =
      action.type === 'create'
        ? TURN_CATEGORY_LABELS[action.category]
        : `${action.entityKind === 'kingdom' ? 'Kingdom' : 'Religion'} structural update`;
    return {
      allowed: false,
      reason: `Hard Block limit reached: max 1 ${label} per turn.`,
      cost: 0,
      remainingInfluence,
      isAdvisoryWarning: false,
      currentCount,
      limit,
    };
  }

  return {
    allowed: true,
    reason: exceedsOne
      ? `Advisory: you have already added ${currentCount}/${limit} in this slot this turn.`
      : null,
    cost: 0,
    remainingInfluence,
    isAdvisoryWarning: settings.mode === 'advisory' && exceedsOne,
    currentCount,
    limit,
  };
}

export function applyTurnAction(
  ledger: TurnLedger,
  settings: TurnRuleSettings,
  action: TurnAction,
): TurnLedger {
  const evaluation = evaluateTurnAction(ledger, settings, action);
  if (!evaluation.allowed) {
    throw new Error(evaluation.reason ?? 'Turn action is not allowed under the current rules.');
  }

  const next: TurnLedger = {
    creations: { ...ledger.creations },
    entityUpdates: { ...ledger.entityUpdates },
    influenceSpent:
      settings.mode === 'influence_points'
        ? ledger.influenceSpent + evaluation.cost
        : ledger.influenceSpent,
  };

  if (action.type === 'create') {
    next.creations[action.category] = (next.creations[action.category] ?? 0) + 1;
  } else {
    next.entityUpdates[action.entityId] = (next.entityUpdates[action.entityId] ?? 0) + 1;
  }

  return next;
}

export function formatRuleModeLabel(mode: TurnRuleSettings['mode']): string {
  if (mode === 'advisory') return 'Advisory Pips';
  if (mode === 'hard_block') return 'Hard Block (1/turn)';
  return 'Influence Points';
}

export function diffRuleSettings(
  prev: TurnRuleSettings,
  next: TurnRuleSettings,
  authorName: string,
  turnNumber: number,
  nowIso: string = new Date().toISOString(),
): RuleChangeNotice[] {
  const notices: RuleChangeNotice[] = [];
  let seq = 0;
  const makeId = () => `rc-${turnNumber}-${Date.now().toString(36)}-${seq++}`;

  if (prev.mode !== next.mode) {
    notices.push({
      id: makeId(),
      turnNumber,
      authorName,
      field: 'mode',
      summary: `${authorName} switched Turn Rules from "${formatRuleModeLabel(prev.mode)}" to "${formatRuleModeLabel(next.mode)}".`,
      createdAt: nowIso,
    });
  }

  if (prev.influencePerTurn !== next.influencePerTurn) {
    notices.push({
      id: makeId(),
      turnNumber,
      authorName,
      field: 'influencePerTurn',
      summary: `${authorName} changed Influence per turn from ${prev.influencePerTurn} IP to ${next.influencePerTurn} IP.`,
      createdAt: nowIso,
    });
  }

  const costKeys = Object.keys(DEFAULT_INFLUENCE_COSTS) as Array<keyof InfluenceCosts>;
  for (const key of costKeys) {
    if (prev.influenceCosts[key] !== next.influenceCosts[key]) {
      notices.push({
        id: makeId(),
        turnNumber,
        authorName,
        field: `influenceCosts.${key}`,
        summary: `${authorName} updated "${key}" cost from ${prev.influenceCosts[key]} IP to ${next.influenceCosts[key]} IP.`,
        createdAt: nowIso,
      });
    }
  }

  return notices;
}

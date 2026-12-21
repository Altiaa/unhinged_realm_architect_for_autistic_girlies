import { describe, expect, it } from 'vitest';
import {
  DEFAULT_INFLUENCE_COSTS,
  DEFAULT_RULE_SETTINGS,
  applyTurnAction,
  createEmptyTurnLedger,
  diffRuleSettings,
  evaluateTurnAction,
} from '../src/core/turnRules';

describe('Turn Rule Engine (Advisory, Hard Block, Influence Points)', () => {
  it('allows extra additions with an advisory warning in advisory mode', () => {
    const ledger0 = createEmptyTurnLedger();
    const first = evaluateTurnAction(ledger0, DEFAULT_RULE_SETTINGS, {
      type: 'create',
      category: 'kingdom',
    });
    expect(first.allowed).toBe(true);
    expect(first.isAdvisoryWarning).toBe(false);

    const ledger1 = applyTurnAction(ledger0, DEFAULT_RULE_SETTINGS, {
      type: 'create',
      category: 'kingdom',
    });
    const second = evaluateTurnAction(ledger1, DEFAULT_RULE_SETTINGS, {
      type: 'create',
      category: 'kingdom',
    });
    expect(second.allowed).toBe(true);
    expect(second.isAdvisoryWarning).toBe(true);
    expect(second.currentCount).toBe(1);
  });

  it('blocks a 2nd creation in the same category and a 2nd update on the same entity in hard_block mode', () => {
    const settings = { ...DEFAULT_RULE_SETTINGS, mode: 'hard_block' as const };
    let ledger = createEmptyTurnLedger();

    ledger = applyTurnAction(ledger, settings, { type: 'create', category: 'kingdom' });
    const blockedKingdom = evaluateTurnAction(ledger, settings, {
      type: 'create',
      category: 'kingdom',
    });
    expect(blockedKingdom.allowed).toBe(false);

    // Different category is still allowed
    const allowedHero = evaluateTurnAction(ledger, settings, {
      type: 'create',
      category: 'hero',
    });
    expect(allowedHero.allowed).toBe(true);

    // 1 structural update per existing kingdom is allowed, 2nd on same kingdom blocked
    ledger = applyTurnAction(ledger, settings, {
      type: 'update_structure',
      entityKind: 'kingdom',
      entityId: 'k1',
    });
    expect(
      evaluateTurnAction(ledger, settings, {
        type: 'update_structure',
        entityKind: 'kingdom',
        entityId: 'k1',
      }).allowed,
    ).toBe(false);
    expect(
      evaluateTurnAction(ledger, settings, {
        type: 'update_structure',
        entityKind: 'kingdom',
        entityId: 'k2',
      }).allowed,
    ).toBe(true);
  });

  it('deducts weighted costs and blocks overspending in influence_points mode', () => {
    const settings = {
      mode: 'influence_points' as const,
      influencePerTurn: 7,
      influenceCosts: { ...DEFAULT_INFLUENCE_COSTS },
    };
    let ledger = createEmptyTurnLedger();

    // Kingdom = 4 IP -> 3 IP remaining
    ledger = applyTurnAction(ledger, settings, { type: 'create', category: 'kingdom' });
    expect(ledger.influenceSpent).toBe(4);

    // Second kingdom (4 IP) cannot fit in 3 IP remaining
    const over = evaluateTurnAction(ledger, settings, {
      type: 'create',
      category: 'kingdom',
    });
    expect(over.allowed).toBe(false);
    expect(over.remainingInfluence).toBe(3);

    // Hero (2 IP) + Law update (1 IP) fit exactly
    ledger = applyTurnAction(ledger, settings, { type: 'create', category: 'hero' });
    ledger = applyTurnAction(ledger, settings, {
      type: 'update_structure',
      entityKind: 'kingdom',
      entityId: 'k1',
    });
    expect(ledger.influenceSpent).toBe(7);

    expect(
      evaluateTurnAction(ledger, settings, { type: 'create', category: 'codex' }).allowed,
    ).toBe(false);
  });

  it('emits RuleChangeNotice entries when ruleMode, budget, or costs change', () => {
    const next = {
      mode: 'influence_points' as const,
      influencePerTurn: 12,
      influenceCosts: { ...DEFAULT_INFLUENCE_COSTS, hero: 5 },
    };
    const notices = diffRuleSettings(DEFAULT_RULE_SETTINGS, next, 'Daisy', 2, '2026-12-20T00:00:00Z');
    expect(notices).toHaveLength(3);
    expect(notices[0].summary).toContain('Daisy');
    expect(notices[0].summary).toContain('Influence Points');
    expect(notices[1].field).toBe('influencePerTurn');
    expect(notices[2].field).toBe('influenceCosts.hero');
  });
});

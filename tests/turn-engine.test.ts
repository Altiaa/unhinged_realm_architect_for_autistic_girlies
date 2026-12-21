import { describe, expect, it } from 'vitest';
import {
  assertEditable,
  collectAllReferencedAssetHashes,
  createNewChronicle,
  resolveWorldAtTurn,
  sealCurrentTurn,
} from '../src/core/turnEngine';
import { DEFAULT_RULE_SETTINGS, diffRuleSettings } from '../src/core/turnRules';

describe('Turn Sealing, Hero Auto-Aging, Rule Warnings & Time-Travel Isolation', () => {
  it('advances +10 base years, auto-ages Alive heroes only, and locks awaiting_import in cadenas mode', () => {
    const c0 = createNewChronicle({ title: 'Ashen Saga', playMode: 'cadenas' });
    c0.entities.heroes['h-alive'] = {
      id: 'h-alive',
      name: 'Lyra',
      portraitRef: 'bank:queen',
      birthTurn: 1,
      startingAge: 25,
      currentAge: 25,
      status: 'Alive',
      kingdomId: null,
      religionId: null,
      languageId: null,
      mapPlacement: null,
      deeds: [],
      notes: '',
      createdTurn: 1,
    };
    c0.entities.heroes['h-fallen'] = {
      id: 'h-fallen',
      name: 'Borin',
      portraitRef: 'bank:knight',
      birthTurn: 1,
      startingAge: 42,
      currentAge: 42,
      status: 'Fallen',
      kingdomId: null,
      religionId: null,
      languageId: null,
      mapPlacement: null,
      deeds: [],
      notes: '',
      createdTurn: 1,
    };

    const { chronicle: c1 } = sealCurrentTurn(c0, {
      authorId: c0.activePlayerId,
      logText: 'The first keep was raised.',
    });

    expect(c1.currentTurnNumber).toBe(2);
    expect(c1.currentBaseYear).toBe(10);
    expect(c1.entities.heroes['h-alive'].currentAge).toBe(35);
    expect(c1.entities.heroes['h-fallen'].currentAge).toBe(42);
    expect(c1.lockState).toBe('awaiting_import');
    expect(() => assertEditable(c1)).toThrow(/awaiting/i);
  });

  it('propagates rule-change warning banner to next turn and clears it once next turn seals', () => {
    const c0 = createNewChronicle({ title: 'Rule Shift Test', playMode: 'hot_seat' });
    const nextRules = { ...DEFAULT_RULE_SETTINGS, mode: 'influence_points' as const };
    c0.activeDraft.ruleChangesThisTurn = diffRuleSettings(
      c0.ruleSettings,
      nextRules,
      'Daisy',
      1,
    );
    c0.ruleSettings = nextRules;

    const { chronicle: c1 } = sealCurrentTurn(c0, {
      authorId: c0.activePlayerId,
      logText: 'Switched to Influence Points.',
    });
    expect(c1.pendingRuleWarnings).toHaveLength(1);
    expect(c1.pendingRuleWarnings[0].summary).toContain('Influence Points');

    // Unlock Hot-Seat turn 2 and seal it without more rule changes -> warning clears
    c1.lockState = 'unlocked';
    const { chronicle: c2 } = sealCurrentTurn(c1, {
      authorId: c1.activePlayerId,
      logText: 'A calm decade.',
    });
    expect(c2.pendingRuleWarnings).toHaveLength(0);
  });

  it('isolates historical Time-Travel snapshots from later deletions and keeps historical-only asset hashes', () => {
    const c0 = createNewChronicle({ title: 'Memory Test', playMode: 'hot_seat' });
    const worldId = c0.atlas.rootWorldIds[0];
    c0.atlas.maps[worldId].baseImageAssetHash = 'hash-turn-1-map';
    c0.entities.kingdoms['k1'] = {
      id: 'k1',
      name: 'Old Crown',
      color: '#5A3278',
      leader: 'Alden',
      leaderSupportLevel: 'Stable',
      leaderSupportNotes: 'Respected',
      laws: [],
      calendar: { unitWord: 'Year', unitsPerBaseYear: 1, epochOffset: 0 },
      notes: '',
      createdTurn: 1,
    };

    const { chronicle: c1 } = sealCurrentTurn(c0, {
      authorId: c0.activePlayerId,
      logText: 'Turn 1 recorded.',
    });

    // Unlock Turn 2, delete Kingdom & replace base map
    c1.lockState = 'unlocked';
    delete c1.entities.kingdoms['k1'];
    c1.atlas.maps[worldId].baseImageAssetHash = 'hash-turn-2-map';

    const past = resolveWorldAtTurn(c1, 1);
    expect(past.isHistorical).toBe(true);
    expect(past.state.entities.kingdoms['k1'].name).toBe('Old Crown');
    expect(past.state.atlas.maps[worldId].baseImageAssetHash).toBe('hash-turn-1-map');

    const present = resolveWorldAtTurn(c1, null);
    expect(present.isHistorical).toBe(false);
    expect(present.state.entities.kingdoms['k1']).toBeUndefined();

    // Asset retention must still include Turn 1's map hash
    const allHashes = collectAllReferencedAssetHashes(c1);
    expect(allHashes.has('hash-turn-1-map')).toBe(true);
    expect(allHashes.has('hash-turn-2-map')).toBe(true);
  });
});

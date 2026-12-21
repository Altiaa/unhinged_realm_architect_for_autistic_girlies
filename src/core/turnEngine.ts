import { createInitialAtlas, makeId } from './atlasHierarchy';
import { BASE_YEARS_PER_TURN } from './calendar';
import { DAISY_DARK_GREEN } from './colors';
import { DEFAULT_RULE_SETTINGS, createEmptyTurnLedger } from './turnRules';
import type {
  Chronicle,
  ChronicleLog,
  PlayMode,
  PlayerProfile,
  TurnRuleSettings,
  TurnSnapshot,
  WorldEntities,
  WorldStateSnapshot,
} from './types';

export function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function createEmptyEntities(): WorldEntities {
  return {
    kingdoms: {},
    religions: {},
    languages: {},
    heroes: {},
    diplomacy: {},
    eras: {
      'era-1': {
        id: 'era-1',
        name: 'First Age',
        startTurn: 1,
        description: 'The dawn of the chronicle.',
        createdTurn: 1,
      },
    },
    codex: {},
    pins: {},
    customStamps: {},
  };
}

export function computeSyncHash(input: string): string {
  // Deterministic 64-bit FNV-1a hex digest for synchronous turn chaining
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((h1 >>> 0) & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export interface CreateChronicleOptions {
  title: string;
  playMode?: PlayMode;
  ruleSettings?: TurnRuleSettings;
  firstPlayerName?: string;
  firstPlayerColor?: string;
  firstPlayerIsDaisy?: boolean;
  initialWorldName?: string;
}

export function createNewChronicle(options: CreateChronicleOptions): Chronicle {
  const now = new Date().toISOString();
  const isDaisy = options.firstPlayerIsDaisy ?? true;
  const firstPlayer: PlayerProfile = {
    id: makeId('player'),
    name: options.firstPlayerName?.trim() || (isDaisy ? 'Daisy' : 'Chronicler'),
    color: isDaisy ? DAISY_DARK_GREEN : options.firstPlayerColor || '#5A3278',
    isDaisy,
    daisyUnlocked: isDaisy,
    joinedTurn: 1,
  };
  const atlas = createInitialAtlas(options.initialWorldName || 'Unknown');
  const ruleSettings = options.ruleSettings
    ? deepClone(options.ruleSettings)
    : deepClone(DEFAULT_RULE_SETTINGS);

  return {
    id: makeId('chr'),
    title: options.title.trim() || 'Untitled Chronicle',
    playMode: options.playMode ?? 'cadenas',
    lockState: 'unlocked',
    ruleSettings,
    pendingRuleWarnings: [],
    players: [firstPlayer],
    activePlayerId: firstPlayer.id,
    currentTurnNumber: 1,
    currentBaseYear: 0,
    atlas,
    entities: createEmptyEntities(),
    assets: {},
    activeDraft: {
      turnNumber: 1,
      baseYear: 0,
      logText: '',
      linkedPinIds: [],
      ledger: createEmptyTurnLedger(),
      ruleChangesThisTurn: [],
    },
    logs: [],
    snapshots: [],
    lastTurnHash: 'GENESIS',
    lastExportUnlockCode: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function assertEditable(chronicle: Chronicle): void {
  if (chronicle.lockState === 'awaiting_import') {
    throw new Error(
      "This chronicle is sealed and awaiting your friend's .chronicle turn file.",
    );
  }
  if (chronicle.lockState === 'hot_seat_handoff') {
    throw new Error('Pass the device and unlock the next player turn before editing.');
  }
}

export function ageLivingHeroes(entities: WorldEntities): WorldEntities {
  const next = deepClone(entities);
  for (const hero of Object.values(next.heroes)) {
    if (hero.status === 'Alive') {
      hero.currentAge += BASE_YEARS_PER_TURN;
    }
  }
  return next;
}

export interface SealTurnPayload {
  authorId: string;
  logText: string;
  linkedPinIds?: string[];
  nowIso?: string;
}

export function sealCurrentTurn(
  chronicle: Chronicle,
  payload: SealTurnPayload,
): { chronicle: Chronicle; sealedLog: ChronicleLog; snapshot: TurnSnapshot } {
  assertEditable(chronicle);
  const author =
    chronicle.players.find((p) => p.id === payload.authorId) ?? chronicle.players[0];
  if (!author) {
    throw new Error('No active player profile found.');
  }

  const now = payload.nowIso ?? new Date().toISOString();
  const turnNumber = chronicle.currentTurnNumber;
  const baseYear = chronicle.currentBaseYear;
  const trimmedText = payload.logText.trim();
  const prevTurnHash = chronicle.lastTurnHash;
  const linkedPinIds = Array.from(
    new Set(payload.linkedPinIds ?? chronicle.activeDraft.linkedPinIds),
  );

  // Freeze an immutable deep clone of the world at this turn BEFORE aging heroes for the next turn
  const frozenState: WorldStateSnapshot = deepClone({
    atlas: chronicle.atlas,
    entities: chronicle.entities,
  });

  const turnHash = computeSyncHash(
    JSON.stringify({
      chronicleId: chronicle.id,
      turnNumber,
      baseYear,
      authorId: author.id,
      text: trimmedText,
      linkedPinIds,
      prevTurnHash,
      ruleChanges: chronicle.activeDraft.ruleChangesThisTurn.map((r) => r.summary),
    }),
  );

  const sealedLog: ChronicleLog = {
    id: makeId('log'),
    turnNumber,
    baseYear,
    authorId: author.id,
    authorName: author.name,
    authorColor: author.color,
    text: trimmedText || '(A quiet decade passed across the realm.)',
    linkedPinIds,
    sealedAt: now,
    prevTurnHash,
    turnHash,
  };

  const snapshot: TurnSnapshot = {
    turnNumber,
    baseYear,
    authorId: author.id,
    authorName: author.name,
    turnHash,
    prevTurnHash,
    sealedAt: now,
    state: frozenState,
  };

  const nextTurnNumber = turnNumber + 1;
  const nextBaseYear = baseYear + BASE_YEARS_PER_TURN;
  const agedEntities = ageLivingHeroes(chronicle.entities);

  // Rotate active player in Hot-Seat mode; lock awaiting import in Cadenas mode
  let nextActivePlayerId = chronicle.activePlayerId;
  let nextLockState: Chronicle['lockState'] = 'awaiting_import';

  if (chronicle.playMode === 'hot_seat') {
    nextLockState = 'hot_seat_handoff';
    if (chronicle.players.length > 1) {
      const idx = chronicle.players.findIndex((p) => p.id === author.id);
      nextActivePlayerId = chronicle.players[(idx + 1) % chronicle.players.length].id;
    }
  }

  // Warnings created THIS turn propagate to the NEXT turn; prior resolved warnings clear on seal
  const nextPendingWarnings = deepClone(chronicle.activeDraft.ruleChangesThisTurn);

  const nextChronicle: Chronicle = {
    ...chronicle,
    lockState: nextLockState,
    activePlayerId: nextActivePlayerId,
    currentTurnNumber: nextTurnNumber,
    currentBaseYear: nextBaseYear,
    entities: agedEntities,
    pendingRuleWarnings: nextPendingWarnings,
    activeDraft: {
      turnNumber: nextTurnNumber,
      baseYear: nextBaseYear,
      logText: '',
      linkedPinIds: [],
      ledger: createEmptyTurnLedger(),
      ruleChangesThisTurn: [],
    },
    logs: [...chronicle.logs, sealedLog],
    snapshots: [...chronicle.snapshots, snapshot],
    lastTurnHash: turnHash,
    updatedAt: now,
  };

  return { chronicle: nextChronicle, sealedLog, snapshot };
}

export function resolveWorldAtTurn(
  chronicle: Chronicle,
  turnNumber: number | null,
): { state: WorldStateSnapshot; isHistorical: boolean; turnNumber: number; baseYear: number } {
  if (turnNumber === null || turnNumber >= chronicle.currentTurnNumber) {
    return {
      state: { atlas: chronicle.atlas, entities: chronicle.entities },
      isHistorical: false,
      turnNumber: chronicle.currentTurnNumber,
      baseYear: chronicle.currentBaseYear,
    };
  }
  const snap = chronicle.snapshots.find((s) => s.turnNumber === turnNumber);
  if (!snap) {
    return {
      state: { atlas: chronicle.atlas, entities: chronicle.entities },
      isHistorical: false,
      turnNumber: chronicle.currentTurnNumber,
      baseYear: chronicle.currentBaseYear,
    };
  }
  return {
    state: snap.state,
    isHistorical: true,
    turnNumber: snap.turnNumber,
    baseYear: snap.baseYear,
  };
}

export function collectAllReferencedAssetHashes(chronicle: Chronicle): Set<string> {
  const hashes = new Set<string>(Object.keys(chronicle.assets));

  const scanState = (state: WorldStateSnapshot) => {
    for (const map of Object.values(state.atlas.maps)) {
      if (map.baseImageAssetHash) hashes.add(map.baseImageAssetHash);
      for (const img of map.placedImages) {
        if (img.assetHash) hashes.add(img.assetHash);
      }
    }
    for (const stamp of Object.values(state.entities.customStamps)) {
      if (stamp.assetHash) hashes.add(stamp.assetHash);
    }
    for (const hero of Object.values(state.entities.heroes)) {
      if (hero.portraitRef.startsWith('asset:')) {
        hashes.add(hero.portraitRef.slice('asset:'.length));
      }
    }
  };

  scanState({ atlas: chronicle.atlas, entities: chronicle.entities });
  for (const snap of chronicle.snapshots) {
    scanState(snap.state);
  }
  return hashes;
}

import { describe, expect, it } from 'vitest';
import {
  exportChronicleBundle,
  inspectAndImportChronicle,
} from '../src/core/chronicleCodec';
import { createNewChronicle, sealCurrentTurn } from '../src/core/turnEngine';

describe('Lightweight .chronicle ZIP Codec & Unlock Code Integrity', () => {
  it('round-trips a sealed turn, retains historical-only assets, and unlocks friend awaiting_import state', async () => {
    const assetMap = new Map<string, Uint8Array>();
    const mapBytesT1 = new Uint8Array([137, 80, 78, 71, 1, 2, 3, 4]);
    const mapBytesT2 = new Uint8Array([137, 80, 78, 71, 9, 8, 7, 6]);
    assetMap.set('hash-map-t1', mapBytesT1);
    assetMap.set('hash-map-t2', mapBytesT2);

    const c0 = createNewChronicle({
      title: 'Chronicle of Ash',
      playMode: 'cadenas',
      firstPlayerName: 'Daisy',
      firstPlayerIsDaisy: true,
    });
    const worldId = c0.atlas.rootWorldIds[0];
    c0.atlas.maps[worldId].baseImageAssetHash = 'hash-map-t1';
    c0.assets['hash-map-t1'] = {
      hash: 'hash-map-t1',
      name: 'first-map.png',
      mimeType: 'image/png',
      ext: 'png',
      kind: 'base_map',
      createdAt: '2026-12-20T00:00:00Z',
    };

    const { chronicle: daisySealedT1 } = sealCurrentTurn(c0, {
      authorId: c0.activePlayerId,
      logText: 'Daisy drew the Iron Wastes.',
    });
    expect(daisySealedT1.lockState).toBe('awaiting_import');

    // Export Daisy's sealed Turn 1
    const export1 = await exportChronicleBundle(daisySealedT1, {
      getAssetBytes: async (hash) => assetMap.get(hash) ?? null,
    });
    expect(export1.manifest.latestTurn).toBe(1);
    expect(export1.manifest.unlockCode).toHaveLength(16);
    expect(export1.manifest.assetHashes).toContain('hash-map-t1');

    // Friend imports brand-new chronicle
    const friendImport = await inspectAndImportChronicle(export1.bytes, null);
    expect(friendImport.verdict).toBe('new_chronicle');
    expect(friendImport.chronicle?.lockState).toBe('unlocked');
    expect(Array.from(friendImport.assets['hash-map-t1'])).toEqual(Array.from(mapBytesT1));

    // Friend takes Turn 2, replaces base map (T1 asset only referenced in Turn 1 snapshot)
    const friendState = friendImport.chronicle!;
    friendState.players.push({
      id: 'p-friend',
      name: 'Luna',
      color: '#5A3278',
      isDaisy: false,
      daisyUnlocked: false,
      joinedTurn: 2,
    });
    friendState.activePlayerId = 'p-friend';
    friendState.atlas.maps[worldId].baseImageAssetHash = 'hash-map-t2';
    friendState.assets['hash-map-t2'] = {
      hash: 'hash-map-t2',
      name: 'second-map.png',
      mimeType: 'image/png',
      ext: 'png',
      kind: 'base_map',
      createdAt: '2026-12-20T00:00:00Z',
    };

    const { chronicle: friendSealedT2 } = sealCurrentTurn(friendState, {
      authorId: 'p-friend',
      logText: 'Luna raised the Silver Spire.',
    });

    const export2 = await exportChronicleBundle(friendSealedT2, {
      getAssetBytes: async (hash) => assetMap.get(hash) ?? null,
    });
    expect(export2.manifest.assetHashes).toContain('hash-map-t1');
    expect(export2.manifest.assetHashes).toContain('hash-map-t2');

    // Daisy imports Luna's Turn 2 bundle -> unlocks Daisy's awaiting_import state!
    const daisyUnlock = await inspectAndImportChronicle(export2.bytes, daisySealedT1);
    expect(daisyUnlock.verdict).toBe('unlock_new_turn');
    expect(daisyUnlock.chronicle?.lockState).toBe('unlocked');
    expect(daisyUnlock.chronicle?.currentTurnNumber).toBe(3);
  });

  it('rejects tampered archives and flags older files as conflict_older_or_diverged', async () => {
    const c0 = createNewChronicle({ title: 'Tamper Check', playMode: 'cadenas' });
    const { chronicle: c1 } = sealCurrentTurn(c0, {
      authorId: c0.activePlayerId,
      logText: 'Turn 1 sealed.',
    });
    const exp1 = await exportChronicleBundle(c1, { getAssetBytes: async () => null });

    // Tamper with a byte
    const tampered = new Uint8Array(exp1.bytes);
    tampered[Math.floor(tampered.length / 2)] ^= 0xff;
    const tamperedResult = await inspectAndImportChronicle(tampered, c1);
    expect(tamperedResult.verdict).toBe('invalid_tampered');

    // Advance local copy to Turn 2, then try importing older Turn 1 bundle
    const c1Unlocked = { ...c1, lockState: 'unlocked' as const };
    const { chronicle: c2 } = sealCurrentTurn(c1Unlocked, {
      authorId: c1.activePlayerId,
      logText: 'Turn 2 sealed.',
    });
    const staleResult = await inspectAndImportChronicle(exp1.bytes, c2);
    expect(staleResult.verdict).toBe('conflict_older_or_diverged');
  });
});

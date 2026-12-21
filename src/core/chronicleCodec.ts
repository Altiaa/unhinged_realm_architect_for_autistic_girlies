import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import { collectAllReferencedAssetHashes, deepClone } from './turnEngine';
import type { Chronicle, ChronicleManifest } from './types';

export interface AssetBinaryStore {
  getAssetBytes(hash: string): Promise<Uint8Array | null>;
}

export type ImportVerdict =
  | 'unlock_new_turn'
  | 'new_chronicle'
  | 'conflict_older_or_diverged'
  | 'invalid_tampered';

export interface ImportInspectionResult {
  verdict: ImportVerdict;
  reason: string;
  manifest: ChronicleManifest | null;
  chronicle: Chronicle | null;
  assets: Record<string, Uint8Array>;
}

export async function sha256Hex(input: string | Uint8Array): Promise<string> {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function computeUnlockCode(
  chronicleId: string,
  latestTurn: number,
  latestTurnHash: string,
  lastAuthorId: string,
): Promise<string> {
  const full = await sha256Hex(`${chronicleId}:${latestTurn}:${latestTurnHash}:${lastAuthorId}`);
  return full.slice(0, 16).toUpperCase();
}

export function buildChronicleFilename(chronicle: Chronicle): string {
  const slug = chronicle.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'chronicle';
  const latestSealed = chronicle.logs[chronicle.logs.length - 1]?.turnNumber ?? 0;
  return `${slug}-t${latestSealed}.chronicle`;
}

export async function exportChronicleBundle(
  chronicle: Chronicle,
  assetStore: AssetBinaryStore,
): Promise<{ bytes: Uint8Array; manifest: ChronicleManifest; filename: string }> {
  const latestLog = chronicle.logs[chronicle.logs.length - 1] ?? null;
  const latestTurn = latestLog?.turnNumber ?? 0;
  const latestTurnHash = latestLog?.turnHash ?? chronicle.lastTurnHash ?? 'GENESIS';
  const lastAuthorId = latestLog?.authorId ?? chronicle.activePlayerId;
  const lastAuthorName =
    latestLog?.authorName ??
    chronicle.players.find((p) => p.id === chronicle.activePlayerId)?.name ??
    'Chronicler';

  const unlockCode = await computeUnlockCode(
    chronicle.id,
    latestTurn,
    latestTurnHash,
    lastAuthorId,
  );

  const referencedHashes = collectAllReferencedAssetHashes(chronicle);
  const files: Record<string, Uint8Array> = {};
  const bundledHashes: string[] = [];

  for (const hash of referencedHashes) {
    const bin = await assetStore.getAssetBytes(hash);
    if (!bin) continue;
    const ext = chronicle.assets[hash]?.ext || 'bin';
    files[`assets/${hash}.${ext}`] = bin;
    bundledHashes.push(hash);
  }

  const exportedState: Chronicle = {
    ...deepClone(chronicle),
    lastExportUnlockCode: unlockCode,
  };

  const manifest: ChronicleManifest = {
    formatVersion: 1,
    appName: 'Unhinged Realm Architect For Autistic Girlies',
    chronicleId: chronicle.id,
    chronicleTitle: chronicle.title,
    latestTurn,
    latestBaseYear: latestLog?.baseYear ?? chronicle.currentBaseYear,
    latestTurnHash,
    lastAuthorId,
    lastAuthorName,
    unlockCode,
    playMode: chronicle.playMode,
    hasRuleWarnings: chronicle.pendingRuleWarnings.length > 0,
    exportedAt: new Date().toISOString(),
    assetHashes: bundledHashes.sort(),
  };

  files['manifest.json'] = strToU8(JSON.stringify(manifest, null, 2));
  files['state.json'] = strToU8(JSON.stringify(exportedState));

  const bytes = zipSync(files, { level: 9 });
  return {
    bytes,
    manifest,
    filename: buildChronicleFilename(chronicle),
  };
}

function validateTurnChain(chronicle: Chronicle): boolean {
  let expectedPrev = 'GENESIS';
  for (const log of chronicle.logs) {
    if (log.prevTurnHash !== expectedPrev) return false;
    expectedPrev = log.turnHash;
  }
  return chronicle.lastTurnHash === expectedPrev;
}

export async function inspectAndImportChronicle(
  bytes: Uint8Array,
  localChronicle: Chronicle | null,
): Promise<ImportInspectionResult> {
  let archive: Record<string, Uint8Array>;
  try {
    archive = unzipSync(bytes);
  } catch {
    return {
      verdict: 'invalid_tampered',
      reason: 'File is not a valid .chronicle ZIP archive.',
      manifest: null,
      chronicle: null,
      assets: {},
    };
  }

  const manifestRaw = archive['manifest.json'];
  const stateRaw = archive['state.json'];
  if (!manifestRaw || !stateRaw) {
    return {
      verdict: 'invalid_tampered',
      reason: 'Archive is missing manifest.json or state.json.',
      manifest: null,
      chronicle: null,
      assets: {},
    };
  }

  let manifest: ChronicleManifest;
  let imported: Chronicle;
  try {
    manifest = JSON.parse(strFromU8(manifestRaw)) as ChronicleManifest;
    imported = JSON.parse(strFromU8(stateRaw)) as Chronicle;
  } catch {
    return {
      verdict: 'invalid_tampered',
      reason: 'Corrupted JSON inside .chronicle bundle.',
      manifest: null,
      chronicle: null,
      assets: {},
    };
  }

  if (manifest.formatVersion !== 1 || !manifest.chronicleId || !imported.id) {
    return {
      verdict: 'invalid_tampered',
      reason: 'Unsupported .chronicle format version or missing ID.',
      manifest,
      chronicle: null,
      assets: {},
    };
  }

  if (manifest.chronicleId !== imported.id) {
    return {
      verdict: 'invalid_tampered',
      reason: 'Manifest chronicleId does not match state.json.',
      manifest,
      chronicle: null,
      assets: {},
    };
  }

  if (!validateTurnChain(imported)) {
    return {
      verdict: 'invalid_tampered',
      reason: 'Turn hash chain verification failed — file may be corrupted or tampered.',
      manifest,
      chronicle: null,
      assets: {},
    };
  }

  const latestLog = imported.logs[imported.logs.length - 1] ?? null;
  const expectedTurn = latestLog?.turnNumber ?? 0;
  const expectedHash = latestLog?.turnHash ?? 'GENESIS';
  const expectedAuthor = latestLog?.authorId ?? imported.activePlayerId;

  const expectedCode = await computeUnlockCode(
    manifest.chronicleId,
    expectedTurn,
    expectedHash,
    expectedAuthor,
  );

  if (
    manifest.latestTurn !== expectedTurn ||
    manifest.latestTurnHash !== expectedHash ||
    manifest.unlockCode !== expectedCode
  ) {
    return {
      verdict: 'invalid_tampered',
      reason: 'Unlock code verification failed — seal integrity could not be confirmed.',
      manifest,
      chronicle: null,
      assets: {},
    };
  }

  const assets: Record<string, Uint8Array> = {};
  for (const [entryPath, data] of Object.entries(archive)) {
    if (!entryPath.startsWith('assets/')) continue;
    const base = entryPath.slice('assets/'.length);
    const dot = base.indexOf('.');
    const hash = dot > 0 ? base.slice(0, dot) : base;
    if (hash) assets[hash] = data;
  }

  // Unlock incoming chronicle for the receiving player
  const unlockedChronicle: Chronicle = {
    ...imported,
    lockState: 'unlocked',
  };

  if (!localChronicle || localChronicle.id !== imported.id) {
    return {
      verdict: 'new_chronicle',
      reason: 'Brand-new chronicle ready to break seal and join.',
      manifest,
      chronicle: unlockedChronicle,
      assets,
    };
  }

  const localLatestLog = localChronicle.logs[localChronicle.logs.length - 1] ?? null;
  const localTurn = localLatestLog?.turnNumber ?? 0;
  const localHash = localLatestLog?.turnHash ?? 'GENESIS';

  const hasLocalPrefix =
    localChronicle.logs.length <= imported.logs.length &&
    localChronicle.logs.every(
      (log, idx) => imported.logs[idx]?.turnHash === log.turnHash,
    );

  if (manifest.latestTurn > localTurn && hasLocalPrefix) {
    return {
      verdict: 'unlock_new_turn',
      reason: `Verified Turn ${manifest.latestTurn} sealed by ${manifest.lastAuthorName}. Unlocking Turn ${unlockedChronicle.currentTurnNumber}!`,
      manifest,
      chronicle: unlockedChronicle,
      assets,
    };
  }

  if (manifest.latestTurn === localTurn && manifest.latestTurnHash === localHash) {
    return {
      verdict: 'conflict_older_or_diverged',
      reason: 'This file matches the exact same turn already saved on this device.',
      manifest,
      chronicle: unlockedChronicle,
      assets,
    };
  }

  return {
    verdict: 'conflict_older_or_diverged',
    reason:
      manifest.latestTurn < localTurn
        ? `This file is older (Turn ${manifest.latestTurn}) than your local copy (Turn ${localTurn}).`
        : 'This chronicle has diverged from your local turn history.',
    manifest,
    chronicle: unlockedChronicle,
    assets,
  };
}

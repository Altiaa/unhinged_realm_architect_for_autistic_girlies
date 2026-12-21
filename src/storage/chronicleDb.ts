import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import { makeId } from '../core/atlasHierarchy';
import { deepClone } from '../core/turnEngine';
import type { AssetRecord, Chronicle, ChronicleSummary } from '../core/types';
import { sha256Hex } from '../core/chronicleCodec';

interface AtlasDbSchema extends DBSchema {
  chronicles: {
    key: string;
    value: Chronicle;
  };
  assets: {
    key: string;
    value: {
      hash: string;
      mimeType: string;
      bytes: Uint8Array;
    };
  };
  meta: {
    key: string;
    value: string;
  };
}

const DB_NAME = 'unhinged-realm-architect-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<AtlasDbSchema>> | null = null;

function getDb(): Promise<IDBPDatabase<AtlasDbSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<AtlasDbSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('chronicles')) {
          db.createObjectStore('chronicles', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('assets')) {
          db.createObjectStore('assets', { keyPath: 'hash' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta');
        }
      },
    });
  }
  return dbPromise;
}

export async function listChronicleSummaries(): Promise<ChronicleSummary[]> {
  const db = await getDb();
  const all = await db.getAll('chronicles');
  return all
    .map((c) => ({
      id: c.id,
      title: c.title,
      currentTurnNumber: c.currentTurnNumber,
      currentBaseYear: c.currentBaseYear,
      playMode: c.playMode,
      lockState: c.lockState,
      updatedAt: c.updatedAt,
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function loadChronicle(id: string): Promise<Chronicle | null> {
  const db = await getDb();
  return (await db.get('chronicles', id)) ?? null;
}

export async function saveChronicle(chronicle: Chronicle): Promise<void> {
  const db = await getDb();
  const stamped: Chronicle = {
    ...chronicle,
    updatedAt: new Date().toISOString(),
  };
  await db.put('chronicles', stamped);
  await db.put('meta', chronicle.id, 'lastChronicleId');
}

export async function deleteChronicle(id: string): Promise<void> {
  const db = await getDb();
  await db.delete('chronicles', id);
  const last = await db.get('meta', 'lastChronicleId');
  if (last === id) {
    await db.delete('meta', 'lastChronicleId');
  }
}

export async function getLastChronicleId(): Promise<string | null> {
  const db = await getDb();
  return (await db.get('meta', 'lastChronicleId')) ?? null;
}

export async function getLocalDevicePlayerId(chronicleId: string): Promise<string | null> {
  const db = await getDb();
  return (await db.get('meta', `devicePlayer:${chronicleId}`)) ?? null;
}

export async function setLocalDevicePlayerId(
  chronicleId: string,
  playerId: string,
): Promise<void> {
  const db = await getDb();
  await db.put('meta', playerId, `devicePlayer:${chronicleId}`);
}

export async function cloneChronicleAsCopy(chronicle: Chronicle, suffix: string = '(Copy)'): Promise<Chronicle> {
  const copy = deepClone(chronicle);
  copy.id = makeId('chr');
  copy.title = `${chronicle.title} ${suffix}`.trim();
  copy.updatedAt = new Date().toISOString();
  await saveChronicle(copy);
  return copy;
}

export async function putAssetBytes(
  hash: string,
  mimeType: string,
  bytes: Uint8Array,
): Promise<void> {
  const db = await getDb();
  await db.put('assets', { hash, mimeType, bytes });
}

export async function getAssetBytes(hash: string): Promise<Uint8Array | null> {
  const db = await getDb();
  const rec = await db.get('assets', hash);
  return rec?.bytes ?? null;
}

export async function getAssetDataUrl(hash: string): Promise<string | null> {
  const db = await getDb();
  const rec = await db.get('assets', hash);
  if (!rec) return null;
  const copy = new Uint8Array(rec.bytes.byteLength);
  copy.set(rec.bytes);
  const blob = new Blob([copy.buffer], { type: rec.mimeType });
  return URL.createObjectURL(blob);
}

export function extFromMime(mime: string, filename: string): string {
  const dot = filename.lastIndexOf('.');
  if (dot >= 0 && filename.length - dot <= 6) {
    return filename.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
  }
  if (mime.includes('svg')) return 'svg';
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
  if (mime.includes('webp')) return 'webp';
  return 'png';
}

export async function storeUploadedImageAsset(
  file: File,
  kind: AssetRecord['kind'],
  knockoutWhite: boolean = false,
): Promise<{ record: AssetRecord; bytes: Uint8Array; objectUrl: string }> {
  let bytes = new Uint8Array(await file.arrayBuffer());
  let mimeType = file.type || 'image/png';
  let width: number | undefined;
  let height: number | undefined;

  if (typeof document !== 'undefined') {
    const tempCopy = new Uint8Array(bytes.byteLength);
    tempCopy.set(bytes);
    const tempUrl = URL.createObjectURL(new Blob([tempCopy.buffer], { type: mimeType }));
    try {
      const img = await loadHtmlImage(tempUrl);
      width = img.naturalWidth || img.width;
      height = img.naturalHeight || img.height;

      if (knockoutWhite && width > 0 && height > 0) {
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imgData = ctx.getImageData(0, 0, width, height);
          const d = imgData.data;
          for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            if (lum > 235) {
              d[i + 3] = 0;
            } else if (lum > 205) {
              d[i + 3] = Math.round(((235 - lum) / 30) * d[i + 3]);
            }
          }
          ctx.putImageData(imgData, 0, 0);
          const outBlob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, 'image/png'),
          );
          if (outBlob) {
            bytes = new Uint8Array(await outBlob.arrayBuffer());
            mimeType = 'image/png';
          }
        }
      }
    } finally {
      URL.revokeObjectURL(tempUrl);
    }
  }

  const hash = await sha256Hex(bytes);
  await putAssetBytes(hash, mimeType, bytes);

  const record: AssetRecord = {
    hash,
    name: file.name || 'Imported Drawing',
    mimeType,
    ext: knockoutWhite ? 'png' : extFromMime(mimeType, file.name),
    kind,
    knockoutWhite,
    width,
    height,
    createdAt: new Date().toISOString(),
  };

  const outCopy = new Uint8Array(bytes.byteLength);
  outCopy.set(bytes);
  const objectUrl = URL.createObjectURL(new Blob([outCopy.buffer], { type: mimeType }));

  return { record, bytes, objectUrl };
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = src;
  });
}

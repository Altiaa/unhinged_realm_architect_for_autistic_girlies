import type { DangerCategory, TerrainType } from '../core/types';

export const TERRAIN_META: Record<
  TerrainType,
  { color: string; tint: string; shortLabel: string; description: string }
> = {
  Mountain: { color: '#63564B', tint: 'rgba(116, 102, 88, 0.22)', shortLabel: 'Mtn', description: 'High peaks & alpine ridges' },
  Plains: { color: '#9E9356', tint: 'rgba(182, 170, 104, 0.18)', shortLabel: 'Pln', description: 'Rolling grasslands & meadows' },
  Swamp: { color: '#536350', tint: 'rgba(89, 108, 86, 0.24)', shortLabel: 'Swp', description: 'Marshes, bogs & fens' },
  Desert: { color: '#BA8B3E', tint: 'rgba(212, 168, 87, 0.22)', shortLabel: 'Des', description: 'Arid dunes & badlands' },
  Forest: { color: '#3E5E35', tint: 'rgba(69, 102, 60, 0.22)', shortLabel: 'For', description: 'Temperate woods & groves' },
  Jungle: { color: '#275736', tint: 'rgba(40, 94, 59, 0.26)', shortLabel: 'Jng', description: 'Dense tropical canopy' },
  River: { color: '#2E6A70', tint: 'rgba(58, 122, 128, 0.26)', shortLabel: 'Riv', description: 'River valleys & waterways' },
  Ocean: { color: '#2A556E', tint: 'rgba(47, 94, 120, 0.25)', shortLabel: 'Ocn', description: 'Open seas & coastal depths' },
};

export const DANGER_META: Record<
  DangerCategory,
  { tint: string; border: string; dot: string }
> = {
  Volcano: { tint: 'rgba(210, 124, 56, 0.18)', border: '#9B481B', dot: '#73300E' },
  Flood: { tint: 'rgba(58, 118, 148, 0.18)', border: '#2A617D', dot: '#1C4459' },
  Blight: { tint: 'rgba(116, 76, 134, 0.18)', border: '#613874', dot: '#442454' },
  Monster: { tint: 'rgba(160, 52, 52, 0.18)', border: '#7C2529', dot: '#591619' },
  Seismic: { tint: 'rgba(156, 112, 52, 0.18)', border: '#7D541E', dot: '#5A3B12' },
  Arcane: { tint: 'rgba(84, 72, 152, 0.18)', border: '#463A8A', dot: '#312763' },
  Custom: { tint: 'rgba(176, 112, 48, 0.17)', border: '#8A511A', dot: '#613710' },
};

const stripeCache = new Map<string, CanvasPattern | null>();
const dangerDotCache = new Map<string, CanvasPattern | null>();
const terrainCache = new Map<string, CanvasPattern | null>();

function seededRand(seedInput: number): () => number {
  let s = seedInput >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Hand-hatched irregular 45-degree dip-pen stripes for contested spheres of influence.
 * Rendered under `multiply` so paper fibers shine through every stroke.
 */
export function getContestedStripePattern(
  ctx: CanvasRenderingContext2D,
  color: string,
  opacity: number = 0.5,
  reverseAngle: boolean = false,
): CanvasPattern | null {
  const key = `${color}:${opacity.toFixed(2)}:${reverseAngle ? 'r' : 'f'}`;
  if (stripeCache.has(key)) return stripeCache.get(key) ?? null;

  const tile = document.createElement('canvas');
  tile.width = 24;
  tile.height = 24;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  // Soft watercolor wash base
  tctx.globalAlpha = Math.max(0.1, Math.min(0.45, opacity * 0.42));
  tctx.fillStyle = color;
  tctx.fillRect(0, 0, 24, 24);

  // Subtle irregular hand-hatched quill strokes
  tctx.globalAlpha = Math.max(0.32, Math.min(0.88, opacity + 0.25));
  tctx.strokeStyle = color;
  tctx.lineCap = 'round';
  const rand = seededRand(reverseAngle ? 7919 : 3571);

  for (let offset = -24; offset <= 48; offset += 8) {
    tctx.lineWidth = 1.1 + rand() * 0.65;
    const j1 = (rand() - 0.5) * 1.4;
    const j2 = (rand() - 0.5) * 1.4;
    tctx.beginPath();
    if (!reverseAngle) {
      tctx.moveTo(offset + j1, 26);
      tctx.quadraticCurveTo(offset + 12 + j2, 12, offset + 24 - j1, -2);
    } else {
      tctx.moveTo(offset + j1, -2);
      tctx.quadraticCurveTo(offset + 12 + j2, 12, offset + 24 - j1, 26);
    }
    tctx.stroke();
  }

  const pattern = ctx.createPattern(tile, 'repeat');
  stripeCache.set(key, pattern);
  return pattern;
}

/**
 * Irregular hand-stippled ink dots over a light watercolor warning wash.
 */
export function getDangerStipplePattern(
  ctx: CanvasRenderingContext2D,
  category: DangerCategory,
  opacity: number = 0.85,
): CanvasPattern | null {
  const key = `${category}:${opacity.toFixed(2)}`;
  if (dangerDotCache.has(key)) return dangerDotCache.get(key) ?? null;

  const meta = DANGER_META[category];
  const tile = document.createElement('canvas');
  tile.width = 28;
  tile.height = 28;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  tctx.globalAlpha = opacity;
  tctx.fillStyle = meta.tint;
  tctx.fillRect(0, 0, 28, 28);

  const rand = seededRand(category.charCodeAt(0) * 997 + category.charCodeAt(1) * 31);
  tctx.fillStyle = meta.dot;
  for (let i = 0; i < 14; i++) {
    const x = 1.5 + rand() * 25;
    const y = 1.5 + rand() * 25;
    const r = 0.65 + rand() * 0.85;
    tctx.globalAlpha = opacity * (0.45 + rand() * 0.45);
    tctx.beginPath();
    tctx.arc(x, y, r, 0, Math.PI * 2);
    tctx.fill();
  }

  const pattern = ctx.createPattern(tile, 'repeat');
  dangerDotCache.set(key, pattern);
  return pattern;
}

/**
 * Delicate hand-inked Tolkien terrain micro-hachures over muted watercolor washes.
 */
export function getTerrainPattern(
  ctx: CanvasRenderingContext2D,
  terrain: TerrainType,
  opacity: number = 0.85,
): CanvasPattern | null {
  const key = `${terrain}:${opacity.toFixed(2)}`;
  if (terrainCache.has(key)) return terrainCache.get(key) ?? null;

  const meta = TERRAIN_META[terrain];
  const tile = document.createElement('canvas');
  tile.width = 28;
  tile.height = 28;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  tctx.globalAlpha = opacity;
  tctx.fillStyle = meta.tint;
  tctx.fillRect(0, 0, 28, 28);
  tctx.strokeStyle = meta.color;
  tctx.fillStyle = meta.color;
  tctx.lineWidth = 1;
  tctx.lineCap = 'round';
  tctx.globalAlpha = opacity * 0.72;

  switch (terrain) {
    case 'Mountain':
      tctx.beginPath();
      tctx.moveTo(4, 21);
      tctx.lineTo(14, 7);
      tctx.lineTo(24, 21);
      tctx.moveTo(14, 7);
      tctx.lineTo(16, 21);
      tctx.stroke();
      break;
    case 'Plains':
      tctx.beginPath();
      tctx.moveTo(3, 12);
      tctx.quadraticCurveTo(8, 11, 13, 12);
      tctx.moveTo(15, 22);
      tctx.quadraticCurveTo(20, 21, 25, 22);
      tctx.stroke();
      break;
    case 'Swamp':
      tctx.beginPath();
      tctx.moveTo(4, 16);
      tctx.lineTo(14, 16);
      tctx.moveTo(7, 16);
      tctx.lineTo(6, 9);
      tctx.moveTo(10, 16);
      tctx.lineTo(11, 10);
      tctx.moveTo(17, 23);
      tctx.lineTo(25, 23);
      tctx.stroke();
      break;
    case 'Desert':
      tctx.beginPath();
      tctx.moveTo(2, 12);
      tctx.quadraticCurveTo(10, 7, 18, 12);
      tctx.arc(8, 20, 0.85, 0, Math.PI * 2);
      tctx.arc(21, 18, 0.85, 0, Math.PI * 2);
      tctx.stroke();
      break;
    case 'Forest':
    case 'Jungle':
      tctx.beginPath();
      tctx.arc(8, 10, terrain === 'Jungle' ? 3.2 : 2.3, 0, Math.PI * 2);
      tctx.arc(20, 21, terrain === 'Jungle' ? 3.2 : 2.3, 0, Math.PI * 2);
      tctx.stroke();
      break;
    case 'River':
    case 'Ocean':
      tctx.beginPath();
      tctx.moveTo(2, 10);
      tctx.quadraticCurveTo(9, 6, 15, 10);
      tctx.quadraticCurveTo(21, 14, 26, 10);
      tctx.moveTo(4, 22);
      tctx.quadraticCurveTo(11, 19, 18, 22);
      tctx.stroke();
      break;
  }

  const pattern = ctx.createPattern(tile, 'repeat');
  terrainCache.set(key, pattern);
  return pattern;
}

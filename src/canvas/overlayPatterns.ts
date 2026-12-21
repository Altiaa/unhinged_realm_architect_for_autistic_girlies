import type { DangerCategory, TerrainType } from '../core/types';

export const TERRAIN_META: Record<
  TerrainType,
  { color: string; tint: string; shortLabel: string; description: string }
> = {
  Mountain: { color: '#6E6359', tint: 'rgba(110, 99, 89, 0.28)', shortLabel: 'Mtn', description: 'High peaks & alpine ridges' },
  Plains: { color: '#B8AD6A', tint: 'rgba(184, 173, 106, 0.22)', shortLabel: 'Pln', description: 'Rolling grasslands & meadows' },
  Swamp: { color: '#5D6E5C', tint: 'rgba(93, 110, 92, 0.30)', shortLabel: 'Swp', description: 'Marshes, bogs & fens' },
  Desert: { color: '#D4A857', tint: 'rgba(212, 168, 87, 0.28)', shortLabel: 'Des', description: 'Arid dunes & badlands' },
  Forest: { color: '#45663C', tint: 'rgba(69, 102, 60, 0.26)', shortLabel: 'For', description: 'Temperate woods & groves' },
  Jungle: { color: '#285E3B', tint: 'rgba(40, 94, 59, 0.32)', shortLabel: 'Jng', description: 'Dense tropical canopy' },
  River: { color: '#3E7A80', tint: 'rgba(62, 122, 128, 0.34)', shortLabel: 'Riv', description: 'River valleys & waterways' },
  Ocean: { color: '#2F5E78', tint: 'rgba(47, 94, 120, 0.32)', shortLabel: 'Ocn', description: 'Open seas & coastal depths' },
};

export const DANGER_META: Record<
  DangerCategory,
  { tint: string; border: string; dot: string }
> = {
  Volcano: { tint: 'rgba(220, 110, 48, 0.22)', border: '#B54A1C', dot: '#8F320D' },
  Flood: { tint: 'rgba(60, 128, 160, 0.22)', border: '#2D6B8A', dot: '#1D4D66' },
  Blight: { tint: 'rgba(128, 92, 148, 0.22)', border: '#6B3F82', dot: '#4F2B63' },
  Monster: { tint: 'rgba(176, 52, 52, 0.22)', border: '#8F2424', dot: '#6B1717' },
  Seismic: { tint: 'rgba(166, 120, 56, 0.22)', border: '#8A5E22', dot: '#634114' },
  Arcane: { tint: 'rgba(104, 86, 180, 0.22)', border: '#4F3FA0', dot: '#392C78' },
  Custom: { tint: 'rgba(196, 118, 48, 0.20)', border: '#9E5A1B', dot: '#6E3E12' },
};

const stripeCache = new Map<string, CanvasPattern | null>();
const dangerDotCache = new Map<string, CanvasPattern | null>();
const terrainCache = new Map<string, CanvasPattern | null>();

export function getContestedStripePattern(
  ctx: CanvasRenderingContext2D,
  color: string,
  opacity: number = 0.5,
  reverseAngle: boolean = false,
): CanvasPattern | null {
  const key = `${color}:${opacity.toFixed(2)}:${reverseAngle ? 'r' : 'f'}`;
  if (stripeCache.has(key)) return stripeCache.get(key) ?? null;

  const tile = document.createElement('canvas');
  tile.width = 16;
  tile.height = 16;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  tctx.globalAlpha = Math.max(0.12, Math.min(0.85, opacity * 0.42));
  tctx.fillStyle = color;
  tctx.fillRect(0, 0, 16, 16);

  tctx.globalAlpha = Math.max(0.3, Math.min(0.95, opacity + 0.15));
  tctx.strokeStyle = color;
  tctx.lineWidth = 3;
  tctx.beginPath();
  if (!reverseAngle) {
    tctx.moveTo(-4, 16);
    tctx.lineTo(16, -4);
    tctx.moveTo(4, 24);
    tctx.lineTo(24, 4);
  } else {
    tctx.moveTo(-4, 0);
    tctx.lineTo(16, 20);
    tctx.moveTo(4, -8);
    tctx.lineTo(24, 12);
  }
  tctx.stroke();

  const pattern = ctx.createPattern(tile, 'repeat');
  stripeCache.set(key, pattern);
  return pattern;
}

export function getDangerStipplePattern(
  ctx: CanvasRenderingContext2D,
  category: DangerCategory,
  opacity: number = 0.85,
): CanvasPattern | null {
  const key = `${category}:${opacity.toFixed(2)}`;
  if (dangerDotCache.has(key)) return dangerDotCache.get(key) ?? null;

  const meta = DANGER_META[category];
  const tile = document.createElement('canvas');
  tile.width = 18;
  tile.height = 18;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  tctx.globalAlpha = opacity;
  tctx.fillStyle = meta.tint;
  tctx.fillRect(0, 0, 18, 18);

  tctx.fillStyle = meta.dot;
  tctx.beginPath();
  tctx.arc(4, 4, 1.4, 0, Math.PI * 2);
  tctx.arc(13, 13, 1.4, 0, Math.PI * 2);
  tctx.arc(13, 4, 0.9, 0, Math.PI * 2);
  tctx.arc(4, 13, 0.9, 0, Math.PI * 2);
  tctx.fill();

  const pattern = ctx.createPattern(tile, 'repeat');
  dangerDotCache.set(key, pattern);
  return pattern;
}

export function getTerrainPattern(
  ctx: CanvasRenderingContext2D,
  terrain: TerrainType,
  opacity: number = 0.85,
): CanvasPattern | null {
  const key = `${terrain}:${opacity.toFixed(2)}`;
  if (terrainCache.has(key)) return terrainCache.get(key) ?? null;

  const meta = TERRAIN_META[terrain];
  const tile = document.createElement('canvas');
  tile.width = 24;
  tile.height = 24;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  tctx.globalAlpha = opacity;
  tctx.fillStyle = meta.tint;
  tctx.fillRect(0, 0, 24, 24);
  tctx.strokeStyle = meta.color;
  tctx.fillStyle = meta.color;
  tctx.lineWidth = 1.1;

  switch (terrain) {
    case 'Mountain':
      tctx.beginPath();
      tctx.moveTo(4, 18);
      tctx.lineTo(12, 6);
      tctx.lineTo(20, 18);
      tctx.stroke();
      break;
    case 'Plains':
      tctx.beginPath();
      tctx.moveTo(3, 12);
      tctx.lineTo(11, 12);
      tctx.moveTo(13, 20);
      tctx.lineTo(21, 20);
      tctx.stroke();
      break;
    case 'Swamp':
      tctx.beginPath();
      tctx.moveTo(4, 14);
      tctx.lineTo(12, 14);
      tctx.moveTo(8, 14);
      tctx.lineTo(8, 8);
      tctx.moveTo(16, 20);
      tctx.lineTo(22, 20);
      tctx.stroke();
      break;
    case 'Desert':
      tctx.beginPath();
      tctx.arc(6, 8, 1.1, 0, Math.PI * 2);
      tctx.arc(18, 16, 1.1, 0, Math.PI * 2);
      tctx.arc(12, 21, 0.8, 0, Math.PI * 2);
      tctx.fill();
      break;
    case 'Forest':
    case 'Jungle':
      tctx.beginPath();
      tctx.arc(7, 9, terrain === 'Jungle' ? 3 : 2.2, 0, Math.PI * 2);
      tctx.arc(17, 19, terrain === 'Jungle' ? 3 : 2.2, 0, Math.PI * 2);
      tctx.stroke();
      break;
    case 'River':
    case 'Ocean':
      tctx.beginPath();
      tctx.moveTo(2, 10);
      tctx.quadraticCurveTo(8, 6, 14, 10);
      tctx.quadraticCurveTo(18, 14, 22, 10);
      tctx.stroke();
      break;
  }

  const pattern = ctx.createPattern(tile, 'repeat');
  terrainCache.set(key, pattern);
  return pattern;
}

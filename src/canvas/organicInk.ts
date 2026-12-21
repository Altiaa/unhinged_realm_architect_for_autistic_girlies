import type { Point2D } from '../core/types';

function hashSeed(seedKey: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedKey.length; i++) {
    h ^= seedKey.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1234567;
}

function makePrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Subdivides a closed polygon with deterministic hand-inked quill wobble so borders
 * look drawn with a real dip pen rather than straight digital segments.
 */
export function buildOrganicPolygon(
  points: Point2D[],
  seedKey: string,
  wobblePx: number = 3.2,
  segmentPx: number = 22,
): Point2D[] {
  if (points.length < 3 || wobblePx <= 0) return points;
  const rand = makePrng(hashSeed(seedKey));
  const out: Point2D[] = [];

  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.min(24, Math.round(len / Math.max(6, segmentPx))));
    const nx = len > 0.001 ? -dy / len : 0;
    const ny = len > 0.001 ? dx / len : 0;

    out.push({ x: a.x, y: a.y });
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const offset = (rand() - 0.5) * 2 * wobblePx * Math.sin(t * Math.PI);
      out.push({
        x: a.x + dx * t + nx * offset,
        y: a.y + dy * t + ny * offset,
      });
    }
  }
  return out;
}

/**
 * Gently wobbles an open polyline (rivers, coastlines, diplomacy routes) deterministically.
 */
export function buildOrganicPolyline(
  points: Point2D[],
  seedKey: string,
  wobblePx: number = 1.6,
): Point2D[] {
  if (points.length < 2 || wobblePx <= 0) return points;
  const rand = makePrng(hashSeed(seedKey));
  return points.map((p, idx) => {
    if (idx === 0 || idx === points.length - 1) return p;
    const prev = points[idx - 1];
    const next = points[idx + 1];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const jitter = (rand() - 0.5) * 2 * wobblePx;
    return { x: p.x + nx * jitter, y: p.y + ny * jitter };
  });
}

/**
 * Traces a smooth closed quadratic curve through organic polygon points.
 */
export function traceSmoothClosedPath(ctx: CanvasRenderingContext2D, pts: Point2D[]): void {
  if (pts.length < 3) return;
  const last = pts[pts.length - 1];
  const first = pts[0];
  ctx.beginPath();
  ctx.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) / 2, (curr.y + next.y) / 2);
  }
  ctx.closePath();
}

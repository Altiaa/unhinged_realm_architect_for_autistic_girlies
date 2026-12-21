import { PARCHMENT_BG } from '../core/colors';

let cachedTileCanvas: HTMLCanvasElement | null = null;

/**
 * Generates a seamless 256x256 warm aged parchment tile with subtle sepia paper grain.
 * Completely offline, deterministic pseudo-random noise.
 */
export function getParchmentTileCanvas(): HTMLCanvasElement {
  if (cachedTileCanvas) return cachedTileCanvas;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = PARCHMENT_BG;
  ctx.fillRect(0, 0, size, size);

  let seed = 133742;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Soft watercolor mottling blobs (wrapped across edges for seamlessness)
  for (let i = 0; i < 42; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 44;
    const isLight = rand() > 0.45;
    const alpha = 0.025 + rand() * 0.04;
    const color = isLight ? `rgba(255, 250, 235, ${alpha})` : `rgba(140, 108, 68, ${alpha})`;

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox + r < 0 || x + ox - r > size || y + oy + r < 0 || y + oy - r > size) {
          continue;
        }
        const g = ctx.createRadialGradient(x + ox, y + oy, 1, x + ox, y + oy, r);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Fine paper fibers / speckles
  for (let i = 0; i < 950; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const dark = rand() > 0.35;
    ctx.fillStyle = dark
      ? `rgba(74, 55, 40, ${0.03 + rand() * 0.06})`
      : `rgba(255, 250, 238, ${0.05 + rand() * 0.07})`;
    ctx.fillRect(x, y, rand() > 0.85 ? 2 : 1, 1);
  }

  cachedTileCanvas = canvas;
  return canvas;
}

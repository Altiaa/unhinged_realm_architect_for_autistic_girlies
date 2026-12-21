import { PARCHMENT_BG } from '../core/colors';

let cachedTileCanvas: HTMLCanvasElement | null = null;

/**
 * Generates a seamless 320x320 sunlit Middle-earth parchment tile with subtle sepia paper fibers
 * and soft tea-stained mottling. Completely offline and deterministic.
 */
export function getParchmentTileCanvas(): HTMLCanvasElement {
  if (cachedTileCanvas) return cachedTileCanvas;

  const size = 320;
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

  // Warm tea-stained watercolor mottling wrapped across edges for seamlessness
  for (let i = 0; i < 52; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 24 + rand() * 56;
    const isLight = rand() > 0.44;
    const alpha = 0.022 + rand() * 0.036;
    const color = isLight ? `rgba(255, 250, 236, ${alpha})` : `rgba(148, 114, 70, ${alpha})`;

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

  // Fine organic vellum fibers & sepia foxing flecks
  for (let i = 0; i < 1100; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const dark = rand() > 0.36;
    ctx.fillStyle = dark
      ? `rgba(82, 59, 38, ${0.028 + rand() * 0.055})`
      : `rgba(255, 251, 240, ${0.04 + rand() * 0.06})`;
    ctx.fillRect(x, y, rand() > 0.82 ? 2.4 : 1.1, rand() > 0.9 ? 1.6 : 1);
  }

  // Subtle iron-gall aging hairlines (faint fibers)
  ctx.lineWidth = 0.5;
  for (let i = 0; i < 36; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 6 + rand() * 14;
    const a = rand() * Math.PI * 2;
    ctx.strokeStyle = `rgba(90, 67, 48, ${0.03 + rand() * 0.04})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  cachedTileCanvas = canvas;
  return canvas;
}

export const PARCHMENT_BG = '#F4EAD2';
export const DAISY_DARK_GREEN = '#1A472A';
export const DAISY_BADGE_GREEN = '#235C38';
export const DAISY_PIN = '6969';

export const PRESET_PLAYER_COLORS: ReadonlyArray<{ label: string; hex: string }> = [
  { label: 'Venetian Carmine', hex: '#7C2529' },
  { label: 'Prussian Indigo', hex: '#264059' },
  { label: 'Burnt Ochre', hex: '#9C5E1F' },
  { label: 'Madder Plum', hex: '#592B47' },
  { label: 'Verdigris Teal', hex: '#255E5C' },
  { label: 'Sepia Iron-Gall', hex: '#4A3728' },
  { label: 'Rosewood Madder', hex: '#7D3049' },
  { label: 'Antique Ochre Gold', hex: '#B37E1E' },
];

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface HSL {
  h: number;
  s: number;
  l: number;
}

export interface ContrastResult {
  swatchHex: string;
  inkHex: string;
  contrastRatio: number;
  wasDarkened: boolean;
}

export function normalizeHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const [r, g, b] = cleaned;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return '#4A3728';
}

export function hexToRgb(hex: string): RGB {
  const norm = normalizeHex(hex).slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl({ r, g, b }: RGB): HSL {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h *= 60;
  }

  return { h, s, l };
}

export function hslToRgb({ h, s, l }: HSL): RGB {
  if (s === 0) {
    const v = l * 255;
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const hn = ((h % 360) + 360) % 360 / 360;
  return {
    r: hue2rgb(hn + 1 / 3) * 255,
    g: hue2rgb(hn) * 255,
    b: hue2rgb(hn - 1 / 3) * 255,
  };
}

function linearizeChannel(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * linearizeChannel(r) +
    0.7152 * linearizeChannel(g) +
    0.0722 * linearizeChannel(b)
  );
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Daisy's Dark Green (#1A472A) and near-identical dark greens are reserved.
 */
export function isReservedDarkGreen(hex: string): boolean {
  const norm = normalizeHex(hex);
  if (norm === DAISY_DARK_GREEN || norm === DAISY_BADGE_GREEN) return true;
  const rgb = hexToRgb(norm);
  const target = hexToRgb(DAISY_DARK_GREEN);
  const dist = Math.hypot(rgb.r - target.r, rgb.g - target.g, rgb.b - target.b);
  if (dist <= 45) return true;
  const { h, s, l } = rgbToHsl(rgb);
  return h >= 105 && h <= 165 && s >= 0.2 && l <= 0.36;
}

export function verifyDaisyPin(pin: string): boolean {
  return pin.trim() === DAISY_PIN;
}

export function canPlayerUseColor(hex: string, daisyUnlocked: boolean): boolean {
  if (!isReservedDarkGreen(hex)) return true;
  return daisyUnlocked;
}

/**
 * Guarantees body ink contrast >= minContrast (default 5.5:1) on warm parchment (#F3E7CC)
 * while keeping the player's exact chosen color as swatchHex for borders/wax seals.
 */
export function ensureParchmentContrast(
  hex: string,
  backgroundHex: string = PARCHMENT_BG,
  minContrast: number = 5.5,
): ContrastResult {
  const swatchHex = normalizeHex(hex);
  const initialRatio = contrastRatio(swatchHex, backgroundHex);
  if (initialRatio >= minContrast) {
    return {
      swatchHex,
      inkHex: swatchHex,
      contrastRatio: Number(initialRatio.toFixed(2)),
      wasDarkened: false,
    };
  }

  const hsl = rgbToHsl(hexToRgb(swatchHex));
  let candidateHex = swatchHex;
  let ratio = initialRatio;
  let l = hsl.l;

  for (let i = 0; i < 40 && ratio < minContrast && l > 0.04; i++) {
    l = Math.max(0.04, l - 0.025);
    candidateHex = rgbToHex(hslToRgb({ h: hsl.h, s: Math.min(0.85, hsl.s + 0.04), l }));
    ratio = contrastRatio(candidateHex, backgroundHex);
  }

  if (ratio < minContrast) {
    candidateHex = '#2E2118';
    ratio = contrastRatio(candidateHex, backgroundHex);
  }

  return {
    swatchHex,
    inkHex: candidateHex,
    contrastRatio: Number(ratio.toFixed(2)),
    wasDarkened: true,
  };
}

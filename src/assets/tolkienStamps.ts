export type StampCategory = 'landforms' | 'flora' | 'water' | 'civilization';

export interface TolkienStampDef {
  id: string;
  name: string;
  category: StampCategory;
  viewBox: string;
  svgInner: string;
}

const INK = '#2E2118';
const SEPIA = '#6B503A';
const WASH = '#DCC8A0';
const WATER = '#4D7C7E';

export const TOLKIEN_STAMPS: ReadonlyArray<TolkienStampDef> = [
  // LANDFORMS (7)
  {
    id: 'single_peak',
    name: 'Single Peak',
    category: 'landforms',
    viewBox: '0 0 64 64',
    svgInner: `
      <polygon points="32,8 8,54 56,54" fill="${WASH}" fill-opacity="0.45"/>
      <path d="M8 54 L32 8 L56 54" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" fill="none"/>
      <path d="M32 8 L30 28 L35 42 L38 54" stroke="${INK}" stroke-width="1.6" fill="none"/>
      <path d="M32 8 L56 54 L38 54 L35 42 L30 28 Z" fill="${SEPIA}" fill-opacity="0.32"/>
      <path d="M37 22 L43 32 M38 30 L47 41 M40 39 L50 50" stroke="${INK}" stroke-width="1.1"/>
      <path d="M18 40 L24 34 M14 48 L22 41" stroke="${SEPIA}" stroke-width="1"/>
    `,
  },
  {
    id: 'mountain_range',
    name: 'Mountain Range',
    category: 'landforms',
    viewBox: '0 0 80 64',
    svgInner: `
      <path d="M4 52 L22 18 L34 36 L44 12 L62 46 L76 52" fill="${WASH}" fill-opacity="0.4"/>
      <path d="M4 52 L22 18 L36 52" stroke="${INK}" stroke-width="2.1" stroke-linejoin="round" fill="none"/>
      <path d="M22 18 L24 34 L36 52 L26 52 Z" fill="${SEPIA}" fill-opacity="0.3"/>
      <path d="M28 52 L44 12 L64 52" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round" fill="none"/>
      <path d="M44 12 L46 32 L64 52 L49 52 Z" fill="${SEPIA}" fill-opacity="0.35"/>
      <path d="M52 52 L64 26 L76 52" stroke="${INK}" stroke-width="2" stroke-linejoin="round" fill="none"/>
      <path d="M64 26 L67 42 L76 52 L68 52 Z" fill="${SEPIA}" fill-opacity="0.3"/>
    `,
  },
  {
    id: 'jagged_peak',
    name: 'Jagged Dark Peak',
    category: 'landforms',
    viewBox: '0 0 64 64',
    svgInner: `
      <path d="M6 54 L20 26 L26 32 L34 6 L40 24 L48 18 L58 54 Z" fill="${SEPIA}" fill-opacity="0.32" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M34 6 L32 30 L38 54" stroke="${INK}" stroke-width="1.8" fill="none"/>
      <path d="M34 6 L40 24 L48 18 L58 54 L38 54 Z" fill="${INK}" fill-opacity="0.28"/>
      <path d="M16 44 L24 36 M20 50 L28 42 M40 36 L50 42 M42 44 L54 50" stroke="${INK}" stroke-width="1.1"/>
    `,
  },
  {
    id: 'volcano',
    name: 'Smoking Volcano',
    category: 'landforms',
    viewBox: '0 0 64 64',
    svgInner: `
      <path d="M30 22 C24 14 34 8 42 10 C48 6 54 12 48 18 C43 22 36 18 33 22" fill="${SEPIA}" fill-opacity="0.28" stroke="${INK}" stroke-width="1.4"/>
      <path d="M6 54 L24 24 Q32 28 40 24 L58 54 Z" fill="${WASH}" fill-opacity="0.55" stroke="${INK}" stroke-width="2.3" stroke-linejoin="round"/>
      <path d="M27 25 Q32 29 37 25" stroke="#8F2424" stroke-width="2.4" fill="none"/>
      <path d="M32 27 L34 38 L31 46 M36 26 L42 41 L46 54" stroke="#8F2424" stroke-width="1.6" fill="none"/>
      <path d="M40 24 L58 54 L42 54 L37 36 Z" fill="${SEPIA}" fill-opacity="0.34"/>
    `,
  },
  {
    id: 'rolling_hills',
    name: 'Rolling Hills',
    category: 'landforms',
    viewBox: '0 0 80 48',
    svgInner: `
      <path d="M4 38 Q22 14 40 34 Q58 10 76 38" stroke="${INK}" stroke-width="2" fill="${WASH}" fill-opacity="0.3"/>
      <path d="M18 42 Q40 22 62 42" stroke="${INK}" stroke-width="1.8" fill="${WASH}" fill-opacity="0.45"/>
      <path d="M28 28 L33 34 M50 26 L56 33 M40 32 L45 38" stroke="${SEPIA}" stroke-width="1.1"/>
    `,
  },
  {
    id: 'chasm',
    name: 'Canyon / Chasm',
    category: 'landforms',
    viewBox: '0 0 64 48',
    svgInner: `
      <path d="M4 18 L20 14 L32 20 L48 14 L60 19 L54 34 L36 30 L24 38 L10 32 Z" fill="${INK}" fill-opacity="0.35" stroke="${INK}" stroke-width="2"/>
      <path d="M16 16 L18 30 M28 19 L26 35 M44 16 L40 30" stroke="${INK}" stroke-width="1.4"/>
    `,
  },
  {
    id: 'cliffs',
    name: 'Sea Cliffs',
    category: 'landforms',
    viewBox: '0 0 64 48',
    svgInner: `
      <path d="M4 16 L44 14 L52 38 L6 38 Z" fill="${WASH}" fill-opacity="0.45" stroke="${INK}" stroke-width="2"/>
      <path d="M12 16 L14 38 M22 15 L24 38 M34 15 L36 38 M44 14 L46 38" stroke="${INK}" stroke-width="1.4"/>
      <path d="M2 40 Q14 36 26 40 T50 40 T62 40" stroke="${WATER}" stroke-width="1.6" fill="none"/>
    `,
  },

  // FLORA & BIOMES (7)
  {
    id: 'pine_cluster',
    name: 'Pine Forest',
    category: 'flora',
    viewBox: '0 0 64 64',
    svgInner: `
      <g stroke="${INK}" stroke-width="1.7" stroke-linejoin="round" fill="#5D6F4B" fill-opacity="0.42">
        <polygon points="18,16 10,36 26,36"/>
        <polygon points="18,26 8,48 28,48"/>
        <polygon points="44,18 36,38 52,38"/>
        <polygon points="44,28 34,48 54,48"/>
        <polygon points="31,10 22,32 40,32"/>
        <polygon points="31,22 20,46 42,46"/>
      </g>
      <path d="M18 48 V55 M31 46 V56 M44 48 V55" stroke="${INK}" stroke-width="2"/>
    `,
  },
  {
    id: 'broadleaf_forest',
    name: 'Broadleaf Woods',
    category: 'flora',
    viewBox: '0 0 64 64',
    svgInner: `
      <path d="M14 40 C6 34 8 20 20 20 C24 10 40 10 44 20 C56 20 58 34 50 40 C44 44 20 44 14 40 Z" fill="#6E7D52" fill-opacity="0.38" stroke="${INK}" stroke-width="2"/>
      <path d="M22 42 V54 M32 40 V56 M42 42 V54" stroke="${INK}" stroke-width="2"/>
      <path d="M18 28 Q24 22 30 28 M34 25 Q40 20 46 27" stroke="${INK}" stroke-width="1.2" fill="none"/>
    `,
  },
  {
    id: 'dead_woods',
    name: 'Dead / Cursed Woods',
    category: 'flora',
    viewBox: '0 0 64 64',
    svgInner: `
      <g stroke="${INK}" stroke-width="2" stroke-linecap="round" fill="none">
        <path d="M18 54 L20 28 L12 18 M20 34 L28 22"/>
        <path d="M36 54 L34 22 L28 10 M34 26 L44 14 M35 38 L46 30"/>
        <path d="M50 54 L49 32 L56 22 M49 38 L42 30"/>
      </g>
      <path d="M8 54 H58" stroke="${SEPIA}" stroke-width="1.2"/>
    `,
  },
  {
    id: 'jungle_palms',
    name: 'Jungle Palms',
    category: 'flora',
    viewBox: '0 0 64 64',
    svgInner: `
      <path d="M22 54 Q20 36 26 24 M44 54 Q46 38 38 26" stroke="${INK}" stroke-width="2.2" fill="none"/>
      <path d="M26 24 Q14 16 8 24 M26 24 Q16 10 28 8 M26 24 Q38 14 40 24 M38 26 Q52 16 58 26 M38 26 Q48 12 36 10" stroke="#486644" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M12 54 H54" stroke="${SEPIA}" stroke-width="1.3"/>
    `,
  },
  {
    id: 'swamp_reeds',
    name: 'Swamp Reeds',
    category: 'flora',
    viewBox: '0 0 64 48',
    svgInner: `
      <path d="M6 34 Q20 30 34 34 T58 34 M12 40 Q32 37 52 40" stroke="${WATER}" stroke-width="1.6" fill="none"/>
      <g stroke="${INK}" stroke-width="1.6" stroke-linecap="round">
        <path d="M16 34 L14 16 M20 34 L21 12 M24 34 L27 18"/>
        <path d="M40 34 L38 18 M44 34 L45 11 M48 34 L52 20"/>
      </g>
      <ellipse cx="21" cy="14" rx="2" ry="5" fill="${SEPIA}"/>
      <ellipse cx="45" cy="13" rx="2" ry="5" fill="${SEPIA}"/>
    `,
  },
  {
    id: 'desert_dunes',
    name: 'Desert Dunes',
    category: 'flora',
    viewBox: '0 0 80 48',
    svgInner: `
      <path d="M4 36 Q24 14 42 30 Q58 14 76 34" stroke="${INK}" stroke-width="2" fill="#E3C78F" fill-opacity="0.5"/>
      <path d="M24 22 Q29 28 24 36 M58 22 Q63 28 58 35" stroke="${SEPIA}" stroke-width="1.3" fill="none"/>
      <path d="M14 38 H68" stroke="${SEPIA}" stroke-width="1" stroke-dasharray="3 3"/>
    `,
  },
  {
    id: 'oasis',
    name: 'Desert Oasis',
    category: 'flora',
    viewBox: '0 0 64 48',
    svgInner: `
      <ellipse cx="32" cy="34" rx="18" ry="7" fill="${WATER}" fill-opacity="0.45" stroke="${INK}" stroke-width="1.6"/>
      <path d="M20 30 Q18 18 22 12 M44 30 Q46 18 42 12" stroke="${INK}" stroke-width="2" fill="none"/>
      <path d="M22 12 Q12 10 10 18 M22 12 Q28 6 32 14 M42 12 Q52 10 54 18 M42 12 Q36 6 32 14" stroke="#486644" stroke-width="2" stroke-linecap="round" fill="none"/>
    `,
  },

  // WATER (6)
  {
    id: 'river_delta',
    name: 'River Delta',
    category: 'water',
    viewBox: '0 0 64 48',
    svgInner: `
      <path d="M32 4 Q30 16 26 24 L10 42 M26 24 L32 44 M26 24 Q38 26 54 42" stroke="${WATER}" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M32 4 Q30 16 26 24 L10 42 M26 24 L32 44 M26 24 Q38 26 54 42" stroke="${INK}" stroke-width="1" fill="none"/>
    `,
  },
  {
    id: 'waterfall',
    name: 'Waterfall',
    category: 'water',
    viewBox: '0 0 64 64',
    svgInner: `
      <path d="M8 20 H56 V48 H8 Z" fill="${WASH}" fill-opacity="0.4" stroke="${INK}" stroke-width="2"/>
      <rect x="24" y="20" width="16" height="28" fill="${WATER}" fill-opacity="0.5"/>
      <path d="M27 20 V48 M32 20 V46 M37 20 V48" stroke="#FAF3E3" stroke-width="1.6"/>
      <path d="M18 50 Q24 45 32 50 T46 50" stroke="${INK}" stroke-width="1.6" fill="none"/>
    `,
  },
  {
    id: 'sea_serpent',
    name: 'Sea Serpent',
    category: 'water',
    viewBox: '0 0 80 48',
    svgInner: `
      <path d="M10 34 Q18 14 28 34 Q38 10 48 34 Q58 18 68 30 L74 22" stroke="${INK}" stroke-width="3" stroke-linecap="round" fill="none"/>
      <circle cx="72" cy="21" r="2.2" fill="${INK}"/>
      <path d="M4 36 Q16 32 28 36 T52 36 T76 36" stroke="${WATER}" stroke-width="2" fill="none"/>
    `,
  },
  {
    id: 'tall_ship',
    name: 'Sailing Ship',
    category: 'water',
    viewBox: '0 0 64 64',
    svgInner: `
      <path d="M12 42 Q32 52 52 42 L48 36 H16 Z" fill="${SEPIA}" fill-opacity="0.65" stroke="${INK}" stroke-width="2"/>
      <path d="M32 36 V10" stroke="${INK}" stroke-width="2.2"/>
      <path d="M32 14 Q48 22 44 33 H32 Z" fill="#FAF3E3" stroke="${INK}" stroke-width="1.8"/>
      <path d="M32 18 Q20 22 20 32 H32 Z" fill="#FAF3E3" stroke="${INK}" stroke-width="1.6"/>
      <path d="M32 10 L42 12 L32 15 Z" fill="#8F2424"/>
      <path d="M8 48 Q20 44 32 48 T56 48" stroke="${WATER}" stroke-width="1.6" fill="none"/>
    `,
  },
  {
    id: 'lighthouse',
    name: 'Lighthouse',
    category: 'water',
    viewBox: '0 0 64 64',
    svgInner: `
      <polygon points="24,52 28,20 36,20 40,52" fill="#FAF3E3" stroke="${INK}" stroke-width="2"/>
      <rect x="26" y="12" width="12" height="8" fill="#D4A838" stroke="${INK}" stroke-width="1.8"/>
      <polygon points="24,12 32,4 40,12" fill="${INK}"/>
      <path d="M12 16 L24 16 M40 16 L52 16 M14 10 L24 14 M40 14 L50 10" stroke="#B8860B" stroke-width="1.5"/>
      <path d="M14 54 H50" stroke="${INK}" stroke-width="2"/>
    `,
  },
  {
    id: 'compass_rose',
    name: 'Compass Rose',
    category: 'water',
    viewBox: '0 0 80 80',
    svgInner: `
      <circle cx="40" cy="40" r="26" stroke="${INK}" stroke-width="1.6" fill="none"/>
      <circle cx="40" cy="40" r="21" stroke="${SEPIA}" stroke-width="1" stroke-dasharray="2 2" fill="none"/>
      <polygon points="40,6 45,35 74,40 45,45 40,74 35,45 6,40 35,35" fill="${INK}"/>
      <polygon points="40,14 43,37 66,40 43,43 40,66 37,43 14,40 37,37" fill="${WASH}"/>
      <polygon points="40,6 45,35 40,40" fill="#8F2424"/>
      <circle cx="40" cy="40" r="4" fill="#B8860B" stroke="${INK}" stroke-width="1.4"/>
      <text x="40" y="5" text-anchor="middle" font-size="6" fill="${INK}" font-family="serif">N</text>
    `,
  },

  // CIVILIZATION (8)
  {
    id: 'hamlet',
    name: 'Village / Hamlet',
    category: 'civilization',
    viewBox: '0 0 64 48',
    svgInner: `
      <g stroke="${INK}" stroke-width="1.8" stroke-linejoin="round">
        <rect x="10" y="26" width="14" height="12" fill="${WASH}"/>
        <polygon points="8,26 17,17 26,26" fill="${SEPIA}"/>
        <rect x="28" y="22" width="16" height="16" fill="${WASH}"/>
        <polygon points="25,22 36,11 47,22" fill="${SEPIA}"/>
        <rect x="44" y="28" width="12" height="10" fill="${WASH}"/>
        <polygon points="42,28 50,20 58,28" fill="${SEPIA}"/>
      </g>
    `,
  },
  {
    id: 'walled_city',
    name: 'Walled City',
    category: 'civilization',
    viewBox: '0 0 72 64',
    svgInner: `
      <path d="M10 50 V28 H16 V32 H22 V28 H28 V32 H44 V28 H50 V32 H56 V28 H62 V50 Z" fill="${WASH}" stroke="${INK}" stroke-width="2"/>
      <rect x="28" y="14" width="16" height="22" fill="${WASH}" stroke="${INK}" stroke-width="2"/>
      <polygon points="25,14 36,4 47,14" fill="#8F2424" stroke="${INK}" stroke-width="1.8"/>
      <path d="M31 50 V40 A5 5 0 0 1 41 40 V50 Z" fill="${INK}"/>
      <path d="M16 40 H20 M52 40 H56" stroke="${INK}" stroke-width="2"/>
    `,
  },
  {
    id: 'citadel',
    name: 'Citadel / Keep',
    category: 'civilization',
    viewBox: '0 0 64 64',
    svgInner: `
      <rect x="14" y="28" width="36" height="26" fill="${WASH}" stroke="${INK}" stroke-width="2"/>
      <rect x="24" y="12" width="16" height="22" fill="${WASH}" stroke="${INK}" stroke-width="2"/>
      <path d="M14 28 V22 H19 V26 H24 M40 26 V22 H45 V26 H50 V28" stroke="${INK}" stroke-width="2"/>
      <path d="M32 12 V4 L42 7 L32 10" stroke="${INK}" stroke-width="1.6" fill="#1A472A"/>
      <path d="M27 54 V43 A5 5 0 0 1 37 43 V54 Z" fill="${INK}"/>
    `,
  },
  {
    id: 'watchtower',
    name: 'Watchtower',
    category: 'civilization',
    viewBox: '0 0 48 64',
    svgInner: `
      <polygon points="16,56 19,20 29,20 32,56" fill="${WASH}" stroke="${INK}" stroke-width="2"/>
      <path d="M15 20 V13 H20 V17 H24 V13 H28 V17 H33 V20 Z" fill="${WASH}" stroke="${INK}" stroke-width="2"/>
      <rect x="22" y="28" width="4" height="7" fill="${INK}"/>
      <path d="M10 56 H38" stroke="${INK}" stroke-width="2"/>
    `,
  },
  {
    id: 'ruins',
    name: 'Ancient Ruins',
    category: 'civilization',
    viewBox: '0 0 64 48',
    svgInner: `
      <g fill="${WASH}" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round">
        <path d="M12 40 V16 L18 20 V40 Z"/>
        <path d="M26 40 V12 H32 V24 L36 28 V40 Z"/>
        <path d="M44 40 V22 L52 18 V40 Z"/>
        <path d="M8 40 H56" stroke-width="2"/>
      </g>
    `,
  },
  {
    id: 'stone_bridge',
    name: 'Stone Bridge',
    category: 'civilization',
    viewBox: '0 0 72 48',
    svgInner: `
      <path d="M6 20 Q36 10 66 20 V38 H56 V30 A8 8 0 0 0 40 30 V38 H32 V30 A8 8 0 0 0 16 30 V38 H6 Z" fill="${WASH}" stroke="${INK}" stroke-width="2"/>
      <path d="M4 40 Q20 36 36 40 T68 40" stroke="${WATER}" stroke-width="1.8" fill="none"/>
    `,
  },
  {
    id: 'port',
    name: 'Harbor / Port',
    category: 'civilization',
    viewBox: '0 0 64 48',
    svgInner: `
      <path d="M32 10 V36 M24 16 H40 M18 30 A14 14 0 0 0 46 30" stroke="${INK}" stroke-width="3" stroke-linecap="round" fill="none"/>
      <circle cx="32" cy="8" r="3" stroke="${INK}" stroke-width="2" fill="none"/>
      <polygon points="18,30 22,24 23,32" fill="${INK}"/>
      <polygon points="46,30 42,24 41,32" fill="${INK}"/>
    `,
  },
  {
    id: 'skull_banner',
    name: 'Battle / Banner',
    category: 'civilization',
    viewBox: '0 0 64 64',
    svgInner: `
      <path d="M20 56 V10" stroke="${INK}" stroke-width="2.4"/>
      <path d="M20 12 H48 L42 22 L48 32 H20 Z" fill="#8F2424" fill-opacity="0.8" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="33" cy="22" r="4" fill="#F3E7CC"/>
      <path d="M12 56 H28" stroke="${INK}" stroke-width="2"/>
    `,
  },
];

export function stampToDataUrl(stamp: TolkienStampDef): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${stamp.viewBox}">${stamp.svgInner}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export interface HeroPortraitDef {
  id: string;
  name: string;
  archetype: string;
  bgTint: string;
  cloak: string;
  accent: string;
  svgFeature: string;
}

const INK = '#2E2118';
const SKIN = '#E8D5B0';

export const HERO_PORTRAITS: ReadonlyArray<HeroPortraitDef> = [
  {
    id: 'queen',
    name: 'Crowned Queen',
    archetype: 'Ruler',
    bgTint: '#E9D9B8',
    cloak: '#6B2B3A',
    accent: '#D4A838',
    svgFeature: `<polygon points="20,26 24,14 32,22 40,14 44,26" fill="#D4A838" stroke="${INK}" stroke-width="1.6"/><path d="M18 32 C18 22 46 22 46 32 L48 46 H16 Z" fill="#4A3222"/>`,
  },
  {
    id: 'ranger',
    name: 'Hooded Ranger',
    archetype: 'Scout',
    bgTint: '#D8DFCE',
    cloak: '#1A472A',
    accent: '#7D5E46',
    svgFeature: `<path d="M16 44 C14 18 32 10 32 10 C32 10 50 18 48 44 L42 40 L22 40 Z" fill="#1A472A" stroke="${INK}" stroke-width="1.8"/><path d="M46 14 L52 50" stroke="${INK}" stroke-width="1.8"/>`,
  },
  {
    id: 'mage',
    name: 'Elder Mage',
    archetype: 'Wizard',
    bgTint: '#D6DCE3',
    cloak: '#34495E',
    accent: '#B8860B',
    svgFeature: `<polygon points="16,28 32,6 48,28" fill="#34495E" stroke="${INK}" stroke-width="1.8"/><path d="M22 36 Q32 54 42 36" fill="#F3E7CC" stroke="${INK}" stroke-width="1.4"/><circle cx="50" cy="20" r="4" fill="#D4A838" stroke="${INK}" stroke-width="1.2"/>`,
  },
  {
    id: 'knight',
    name: 'Armored Knight',
    archetype: 'Champion',
    bgTint: '#DCD6CE',
    cloak: '#5D5A58',
    accent: '#8F2424',
    svgFeature: `<path d="M20 40 V24 Q32 12 44 24 V40 Z" fill="#8C8984" stroke="${INK}" stroke-width="1.8"/><path d="M24 28 H40 M32 20 V38" stroke="${INK}" stroke-width="2"/><path d="M32 14 C36 8 44 10 46 18" stroke="#8F2424" stroke-width="3" fill="none"/>`,
  },
  {
    id: 'oracle',
    name: 'Mystic Oracle',
    archetype: 'Seer',
    bgTint: '#E2D8E6',
    cloak: '#5A3278',
    accent: '#E8C96A',
    svgFeature: `<path d="M16 48 Q16 14 32 14 Q48 14 48 48" fill="#5A3278" stroke="${INK}" stroke-width="1.8"/><circle cx="32" cy="18" r="3.5" fill="#E8C96A" stroke="${INK}" stroke-width="1.2"/>`,
  },
  {
    id: 'bard',
    name: 'Wandering Bard',
    archetype: 'Minstrel',
    bgTint: '#EBD9C2',
    cloak: '#8F3E24',
    accent: '#D4A838',
    svgFeature: `<path d="M18 24 Q32 12 46 22 Z" fill="#8F3E24" stroke="${INK}" stroke-width="1.6"/><path d="M40 16 Q50 8 54 14" stroke="#E8C96A" stroke-width="2.2" fill="none"/><path d="M14 54 L24 44" stroke="${INK}" stroke-width="2.2"/>`,
  },
  {
    id: 'navigator',
    name: 'Sea Navigator',
    archetype: 'Captain',
    bgTint: '#D2E0E0',
    cloak: '#1D525C',
    accent: '#B8860B',
    svgFeature: `<path d="M14 26 Q32 10 50 26 L44 30 H20 Z" fill="#2E2118"/><circle cx="50" cy="46" r="6" fill="none" stroke="#B8860B" stroke-width="1.8"/><path d="M50 40 V52 M44 46 H56" stroke="#B8860B" stroke-width="1.2"/>`,
  },
  {
    id: 'forgemaster',
    name: 'Forge-Master',
    archetype: 'Artisan',
    bgTint: '#E8D0BD',
    cloak: '#613424',
    accent: '#C46828',
    svgFeature: `<path d="M20 34 Q32 52 44 34 L42 28 H22 Z" fill="#614835" stroke="${INK}" stroke-width="1.6"/><rect x="46" y="18" width="8" height="12" fill="#5D5A58" stroke="${INK}" stroke-width="1.5"/><path d="M50 30 V50" stroke="${INK}" stroke-width="2.4"/>`,
  },
  {
    id: 'cleric',
    name: 'High Cleric',
    archetype: 'Healer',
    bgTint: '#EFE6D1',
    cloak: '#8B6914',
    accent: '#F3E7CC',
    svgFeature: `<circle cx="32" cy="24" r="14" fill="none" stroke="#B8860B" stroke-width="2" stroke-dasharray="3 2"/><path d="M18 46 Q20 18 32 18 Q44 18 46 46" fill="#8B6914" fill-opacity="0.7" stroke="${INK}" stroke-width="1.6"/>`,
  },
  {
    id: 'shadow_scout',
    name: 'Shadow Scout',
    archetype: 'Spy',
    bgTint: '#D0CEC9',
    cloak: '#2E2118',
    accent: '#8F2424',
    svgFeature: `<path d="M14 48 C14 14 50 14 50 48 Z" fill="#2E2118"/><rect x="22" y="31" width="20" height="8" rx="2" fill="#4A3728"/><path d="M25 27 H29 M35 27 H39" stroke="#F3E7CC" stroke-width="2"/>`,
  },
  {
    id: 'runesmith',
    name: 'Runesmith',
    archetype: 'Scholar',
    bgTint: '#DED8CE',
    cloak: '#4A5D6E',
    accent: '#D4A838',
    svgFeature: `<path d="M20 22 H44 L42 16 H22 Z" fill="#B8860B" stroke="${INK}" stroke-width="1.5"/><path d="M22 36 Q32 48 42 36" fill="#8C8984" stroke="${INK}" stroke-width="1.4"/><path d="M49 20 L53 26 L49 32 L45 26 Z" fill="none" stroke="#1F4B7A" stroke-width="1.8"/>`,
  },
  {
    id: 'exile_prince',
    name: 'Exile Prince',
    archetype: 'Wanderer',
    bgTint: '#E6D6CC',
    cloak: '#6E2D2D',
    accent: '#C4A26B',
    svgFeature: `<path d="M18 24 C22 14 42 14 46 24 L42 30 H22 Z" fill="#3C2B20"/><path d="M22 24 H42" stroke="#D4A838" stroke-width="2.2"/><path d="M18 46 Q32 38 46 46" stroke="#C4A26B" stroke-width="2" fill="none"/>`,
  },
  {
    id: 'beast_tamer',
    name: 'Beast Tamer',
    archetype: 'Warden',
    bgTint: '#DFE0CD',
    cloak: '#6B503A',
    accent: '#8C6239',
    svgFeature: `<path d="M16 36 C12 20 24 12 32 14 C40 12 52 20 48 36 Z" fill="#7D5E46" stroke="${INK}" stroke-width="1.6"/><polygon points="20,16 14,6 26,13" fill="#E8D5B0" stroke="${INK}" stroke-width="1.4"/><polygon points="44,16 50,6 38,13" fill="#E8D5B0" stroke="${INK}" stroke-width="1.4"/>`,
  },
  {
    id: 'scribe',
    name: 'Scholar Scribe',
    archetype: 'Chronicler',
    bgTint: '#EFE3C6',
    cloak: '#4A3728',
    accent: '#1A472A',
    svgFeature: `<circle cx="27" cy="28" r="4" fill="none" stroke="${INK}" stroke-width="1.5"/><circle cx="37" cy="28" r="4" fill="none" stroke="${INK}" stroke-width="1.5"/><path d="M31 28 H33" stroke="${INK}" stroke-width="1.4"/><path d="M46 14 Q52 26 46 40" stroke="#1A472A" stroke-width="2.6" fill="none"/>`,
  },
  {
    id: 'herald',
    name: 'Herald Bannerman',
    archetype: 'Envoy',
    bgTint: '#E9DCD2',
    cloak: '#8F2424',
    accent: '#E8C96A',
    svgFeature: `<path d="M18 42 V22 H46 V42" fill="#8F2424" fill-opacity="0.7" stroke="${INK}" stroke-width="1.6"/><polygon points="24,22 32,10 40,22" fill="#D4A838" stroke="${INK}" stroke-width="1.4"/><path d="M50 10 V52" stroke="${INK}" stroke-width="2"/>`,
  },
  {
    id: 'alchemist',
    name: 'Swamp Alchemist',
    archetype: 'Herbalist',
    bgTint: '#D2DFD4',
    cloak: '#3B5E4A',
    accent: '#B8860B',
    svgFeature: `<path d="M16 32 Q32 10 48 32" fill="#3B5E4A" stroke="${INK}" stroke-width="1.8"/><circle cx="28" cy="29" r="3" fill="#D4A838" stroke="${INK}" stroke-width="1.2"/><circle cx="36" cy="29" r="3" fill="#D4A838" stroke="${INK}" stroke-width="1.2"/><path d="M48 44 Q52 50 48 52 Q44 50 48 44 Z" fill="#4D7C7E"/>`,
  },
  {
    id: 'nomad',
    name: 'Desert Nomad',
    archetype: 'Guide',
    bgTint: '#EFD8B0',
    cloak: '#A66321',
    accent: '#F3E7CC',
    svgFeature: `<path d="M16 34 Q18 14 32 14 Q46 14 48 34 Z" fill="#F3E7CC" stroke="${INK}" stroke-width="1.6"/><path d="M18 22 H46" stroke="#A66321" stroke-width="2.5"/><path d="M20 34 Q32 42 44 34" fill="#F3E7CC" stroke="${INK}" stroke-width="1.4"/>`,
  },
  {
    id: 'ice_warden',
    name: 'Ice Warden',
    archetype: 'Sentinel',
    bgTint: '#D8E3E8',
    cloak: '#2E4C61',
    accent: '#D9E8EE',
    svgFeature: `<path d="M16 48 Q20 14 32 14 Q44 14 48 48" fill="#D9E8EE" stroke="${INK}" stroke-width="1.7"/><path d="M20 22 H44" stroke="#2E4C61" stroke-width="3"/>`,
  },
  {
    id: 'cartographer',
    name: 'Sky Cartographer',
    archetype: 'Astronomer',
    bgTint: '#D7DCE8',
    cloak: '#2F3D66',
    accent: '#E8C96A',
    svgFeature: `<circle cx="32" cy="14" r="4" fill="#E8C96A" stroke="${INK}" stroke-width="1.2"/><path d="M16 24 L32 16 L48 24 Z" fill="#2F3D66" stroke="${INK}" stroke-width="1.6"/><circle cx="50" cy="44" r="5" fill="none" stroke="#E8C96A" stroke-width="1.6"/>`,
  },
  {
    id: 'chronicler',
    name: 'Ancient Chronicler',
    archetype: 'Elder',
    bgTint: '#E5DAC3',
    cloak: '#4A3728',
    accent: '#B8860B',
    svgFeature: `<path d="M18 32 C18 14 46 14 46 32" fill="#D9D3C7" stroke="${INK}" stroke-width="1.6"/><path d="M22 36 Q32 54 42 36" fill="#D9D3C7" stroke="${INK}" stroke-width="1.4"/><rect x="44" y="38" width="12" height="14" fill="#F3E7CC" stroke="${INK}" stroke-width="1.4"/>`,
  },
];

export function portraitToDataUrl(portrait: HeroPortraitDef): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <clipPath id="medallion"><circle cx="32" cy="32" r="28"/></clipPath>
    </defs>
    <circle cx="32" cy="32" r="30" fill="${portrait.accent}" stroke="${INK}" stroke-width="2.4"/>
    <circle cx="32" cy="32" r="27" fill="${portrait.bgTint}"/>
    <g clip-path="url(#medallion)">
      <path d="M10 62 C12 42 22 38 32 38 C42 38 52 42 54 62 Z" fill="${portrait.cloak}" stroke="${INK}" stroke-width="1.8"/>
      <ellipse cx="32" cy="29" rx="10" ry="12" fill="${SKIN}" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="28.5" cy="28" r="1.4" fill="${INK}"/>
      <circle cx="35.5" cy="28" r="1.4" fill="${INK}"/>
      <path d="M29 35 Q32 37 35 35" stroke="${INK}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      ${portrait.svgFeature}
    </g>
    <circle cx="32" cy="32" r="27" fill="none" stroke="${INK}" stroke-width="1.4" opacity="0.65"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function resolveHeroPortraitUrl(
  portraitRef: string,
  assetUrls: Record<string, string>,
): string {
  if (portraitRef.startsWith('asset:')) {
    const hash = portraitRef.slice('asset:'.length);
    if (assetUrls[hash]) return assetUrls[hash];
  }
  const id = portraitRef.startsWith('bank:') ? portraitRef.slice('bank:'.length) : portraitRef;
  const found = HERO_PORTRAITS.find((p) => p.id === id) ?? HERO_PORTRAITS[0];
  return portraitToDataUrl(found);
}

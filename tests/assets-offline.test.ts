import { describe, expect, it } from 'vitest';
import { HERO_PORTRAITS, portraitToDataUrl } from '../src/assets/heroPortraits';
import { TOLKIEN_STAMPS, stampToDataUrl } from '../src/assets/tolkienStamps';

function hasForbiddenUrl(str: string): boolean {
  const withoutXmlNs = str
    .replaceAll('http://www.w3.org/2000/svg', '')
    .replaceAll('http://www.w3.org/1999/xlink', '');
  return /https?:\/\//i.test(withoutXmlNs);
}

describe('Offline Tolkien Vector Stamps & Woodcut Hero Portraits', () => {
  it('bundles 28 crisp vector Tolkien stamps with zero external URLs', () => {
    expect(TOLKIEN_STAMPS.length).toBe(28);
    const ids = new Set<string>();
    for (const stamp of TOLKIEN_STAMPS) {
      expect(ids.has(stamp.id)).toBe(false);
      ids.add(stamp.id);
      const url = stampToDataUrl(stamp);
      expect(url.startsWith('data:image/svg+xml;utf8,')).toBe(true);
      expect(hasForbiddenUrl(stamp.svgInner)).toBe(false);
    }
  });

  it('bundles 20 distinct offline woodcut Hero portraits with zero external URLs', () => {
    expect(HERO_PORTRAITS.length).toBe(20);
    const ids = new Set<string>();
    for (const portrait of HERO_PORTRAITS) {
      expect(ids.has(portrait.id)).toBe(false);
      ids.add(portrait.id);
      const url = portraitToDataUrl(portrait);
      expect(url.startsWith('data:image/svg+xml;utf8,')).toBe(true);
      expect(hasForbiddenUrl(portrait.svgFeature)).toBe(false);
    }
  });
});

import { describe, expect, it } from 'vitest';
import {
  DAISY_DARK_GREEN,
  DAISY_PIN,
  PARCHMENT_BG,
  canPlayerUseColor,
  contrastRatio,
  ensureParchmentContrast,
  isReservedDarkGreen,
  verifyDaisyPin,
} from '../src/core/colors';
import {
  BASE_YEARS_PER_TURN,
  convertBaseYears,
  formatTurnDate,
  formatTurnSpan,
} from '../src/core/calendar';

describe('Daisy Dark Green PIN 6969 Guard & Parchment Contrast', () => {
  it('reserves Daisy Dark Green and near-identical dark greens', () => {
    expect(isReservedDarkGreen(DAISY_DARK_GREEN)).toBe(true);
    expect(isReservedDarkGreen('#194629')).toBe(true);
    expect(isReservedDarkGreen('#1F5231')).toBe(true);
    expect(isReservedDarkGreen('#5A3278')).toBe(false);
    expect(isReservedDarkGreen('#8F2424')).toBe(false);
  });

  it('blocks dark green without PIN 6969 and unlocks with PIN 6969', () => {
    expect(verifyDaisyPin('0000')).toBe(false);
    expect(verifyDaisyPin('6968')).toBe(false);
    expect(verifyDaisyPin(DAISY_PIN)).toBe(true);
    expect(canPlayerUseColor(DAISY_DARK_GREEN, false)).toBe(false);
    expect(canPlayerUseColor('#194629', false)).toBe(false);
    expect(canPlayerUseColor(DAISY_DARK_GREEN, true)).toBe(true);
    expect(canPlayerUseColor('#8F2424', false)).toBe(true);
  });

  it('ensures Daisy Dark Green exceeds WCAG AAA (8.5:1+) contrast on parchment', () => {
    expect(contrastRatio(DAISY_DARK_GREEN, PARCHMENT_BG)).toBeGreaterThan(8.5);
  });

  it('auto-darkens bright friend colors to >= 5.5:1 while keeping original swatchHex', () => {
    const brightYellow = ensureParchmentContrast('#FFE600', PARCHMENT_BG, 5.5);
    expect(brightYellow.swatchHex).toBe('#FFE600');
    expect(brightYellow.wasDarkened).toBe(true);
    expect(brightYellow.contrastRatio).toBeGreaterThanOrEqual(5.5);
    expect(contrastRatio(brightYellow.inkHex, PARCHMENT_BG)).toBeGreaterThanOrEqual(5.5);

    const royalPlum = ensureParchmentContrast('#5A3278', PARCHMENT_BG, 5.5);
    expect(royalPlum.wasDarkened).toBe(false);
    expect(royalPlum.inkHex).toBe('#5A3278');
  });
});

describe('10-Base-Year Custom Calendar Engine', () => {
  it('uses 10 base years per turn', () => {
    expect(BASE_YEARS_PER_TURN).toBe(10);
    expect(formatTurnDate(0)).toBe('0 Years');
    expect(formatTurnDate(10)).toBe('10 Years');
    expect(formatTurnSpan(10)).toBe('+10 Years');
  });

  it('translates 1 base year = 2 Half-Years cleanly', () => {
    const cal = { unitWord: 'Half-Year', unitsPerBaseYear: 2, epochOffset: 0 };
    expect(formatTurnDate(0, cal)).toBe('0 Half-Years');
    expect(formatTurnDate(10, cal)).toBe('20 Half-Years');
    expect(formatTurnSpan(10, cal)).toBe('+20 Half-Years');
  });

  it('guards against invalid <=0 or NaN scales and eliminates float drift', () => {
    const zeroCal = { unitWord: 'Cycle', unitsPerBaseYear: 0, epochOffset: 0 };
    const negCal = { unitWord: 'Cycle', unitsPerBaseYear: -5, epochOffset: 0 };
    const nanCal = { unitWord: 'Cycle', unitsPerBaseYear: Number.NaN, epochOffset: Number.NaN };
    expect(convertBaseYears(10, zeroCal)).toBe(10);
    expect(convertBaseYears(10, negCal)).toBe(10);
    expect(convertBaseYears(10, nanCal)).toBe(10);

    const driftCal = { unitWord: 'Season', unitsPerBaseYear: 0.3, epochOffset: 0.1 };
    expect(convertBaseYears(3, driftCal)).toBe(1);
    expect(formatTurnDate(3, driftCal)).toBe('1 Season');
  });
});

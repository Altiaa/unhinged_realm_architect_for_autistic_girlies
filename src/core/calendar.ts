import type { CalendarConfig, CalendarPerspective, WorldEntities } from './types';

export const BASE_YEARS_PER_TURN = 10;

export const DEFAULT_BASE_CALENDAR: CalendarConfig = {
  unitWord: 'Year',
  unitsPerBaseYear: 1,
  epochOffset: 0,
};

function sanitizeCalendar(calendar: CalendarConfig | null | undefined): CalendarConfig {
  if (!calendar) return DEFAULT_BASE_CALENDAR;
  const rawScale = Number(calendar.unitsPerBaseYear);
  const unitsPerBaseYear =
    Number.isFinite(rawScale) && rawScale > 0 ? rawScale : DEFAULT_BASE_CALENDAR.unitsPerBaseYear;
  const rawOffset = Number(calendar.epochOffset);
  const epochOffset = Number.isFinite(rawOffset) ? rawOffset : 0;
  const unitWord = calendar.unitWord?.trim() || 'Year';
  return { unitWord, unitsPerBaseYear, epochOffset };
}

function cleanNumber(val: number): number {
  const rounded = Math.round(val * 1000) / 1000;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function pluralize(word: string, value: number): string {
  const abs = Math.abs(value);
  if (abs === 1) return word;
  if (word.endsWith('s') || word.endsWith('S')) return word;
  return `${word}s`;
}

export function resolveActiveCalendar(
  perspective: CalendarPerspective,
  entities: Pick<WorldEntities, 'kingdoms' | 'religions' | 'languages'>,
): { label: string; color: string; calendar: CalendarConfig } {
  if (perspective.kind === 'kingdom' && perspective.entityId) {
    const k = entities.kingdoms[perspective.entityId];
    if (k) return { label: k.name, color: k.color, calendar: sanitizeCalendar(k.calendar) };
  }
  if (perspective.kind === 'religion' && perspective.entityId) {
    const r = entities.religions[perspective.entityId];
    if (r) return { label: r.name, color: r.color, calendar: sanitizeCalendar(r.calendar) };
  }
  if (perspective.kind === 'language' && perspective.entityId) {
    const l = entities.languages[perspective.entityId];
    if (l) return { label: l.name, color: l.color, calendar: sanitizeCalendar(l.calendar) };
  }
  return { label: 'Base Chronicle', color: '#4A3728', calendar: DEFAULT_BASE_CALENDAR };
}

export function convertBaseYears(baseYears: number, calendar?: CalendarConfig | null): number {
  const safe = sanitizeCalendar(calendar);
  const safeBase = Number.isFinite(baseYears) ? baseYears : 0;
  return cleanNumber(safeBase * safe.unitsPerBaseYear + safe.epochOffset);
}

export function formatTurnDate(baseYears: number, calendar?: CalendarConfig | null): string {
  const safe = sanitizeCalendar(calendar);
  const value = convertBaseYears(baseYears, safe);
  return `${value} ${pluralize(safe.unitWord, value)}`;
}

export function formatTurnSpan(baseYears: number, calendar?: CalendarConfig | null): string {
  const safe = sanitizeCalendar(calendar);
  const safeBase = Number.isFinite(baseYears) ? baseYears : 0;
  const span = cleanNumber(safeBase * safe.unitsPerBaseYear);
  const sign = span > 0 ? '+' : '';
  return `${sign}${span} ${pluralize(safe.unitWord, span)}`;
}

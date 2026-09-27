/**
 * Unit display. Curriculum values are canonical metric (mm, degrees, grams, mm³).
 * Imperial display converts at render time only; canonical values are never
 * modified, and prose shows the canonical value alongside so the design intent
 * (e.g. "50 mm") is preserved exactly.
 */
import type { DimensionKind } from '@/curriculum/types';

export type UnitSystem = 'metric' | 'imperial';

export const MM_PER_INCH = 25.4;
export const MM3_PER_IN3 = MM_PER_INCH ** 3;
export const GRAMS_PER_OUNCE = 28.349523125;

/** toFixed without trailing zeros; avoids "-0". */
export function trimNumber(value: number, decimals: number): string {
  const s = value.toFixed(decimals);
  const t = s.includes('.') ? s.replace(/\.?0+$/, '') : s;
  return t === '-0' ? '0' : t;
}

export function groupThousands(s: string): string {
  const [int = '', frac] = s.split('.');
  const sign = int.startsWith('-') ? '-' : '';
  const digits = sign ? int.slice(1) : int;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return sign + grouped + (frac !== undefined ? `.${frac}` : '');
}

/** Number only (used inside drawings, where the sheet states the unit). */
export function formatDimensionValue(value: number, kind: DimensionKind, units: UnitSystem): string {
  switch (kind) {
    case 'length':
      return units === 'imperial' ? trimNumber(value / MM_PER_INCH, 3) : trimNumber(value, 2);
    case 'angle':
      return `${trimNumber(value, 2)}°`;
    case 'count':
      return String(Math.round(value));
    case 'ratio':
      return trimNumber(value, 3);
    case 'mass':
      return units === 'imperial' ? trimNumber(value / GRAMS_PER_OUNCE, 2) : trimNumber(value, 1);
    case 'volume':
      return units === 'imperial' ? trimNumber(value / MM3_PER_IN3, 3) : groupThousands(trimNumber(value, 1));
  }
}

/** Value with unit for prose. Imperial shows the canonical metric value in parentheses. */
export function formatDimension(value: number, kind: DimensionKind, units: UnitSystem): string {
  switch (kind) {
    case 'length':
      return units === 'imperial' ? `${trimNumber(value / MM_PER_INCH, 3)} in (${trimNumber(value, 2)} mm)` : `${trimNumber(value, 2)} mm`;
    case 'angle':
      return `${trimNumber(value, 2)}°`;
    case 'count':
      return String(Math.round(value));
    case 'ratio':
      return trimNumber(value, 3);
    case 'mass':
      return units === 'imperial' ? `${trimNumber(value / GRAMS_PER_OUNCE, 2)} oz (${trimNumber(value, 1)} g)` : `${trimNumber(value, 1)} g`;
    case 'volume':
      return units === 'imperial'
        ? `${trimNumber(value / MM3_PER_IN3, 3)} in³ (${groupThousands(trimNumber(value, 1))} mm³)`
        : `${groupThousands(trimNumber(value, 1))} mm³`;
  }
}

export const unitLabel = (kind: DimensionKind, units: UnitSystem): string => {
  switch (kind) {
    case 'length':
      return units === 'imperial' ? 'in' : 'mm';
    case 'angle':
      return '°';
    case 'mass':
      return units === 'imperial' ? 'oz' : 'g';
    case 'volume':
      return units === 'imperial' ? 'in³' : 'mm³';
    default:
      return '';
  }
};

/** Parse user input such as "2,941.1", "12.5 mm" or "0.5in" into canonical mm. */
export function parseLengthInput(raw: string): number | null {
  const s = raw.trim().toLowerCase().replace(/,/g, '');
  const m = s.match(/^(-?\d+(?:\.\d+)?|-?\.\d+)\s*(mm|in|inch|inches|")?$/);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n)) return null;
  return m[2] && m[2] !== 'mm' ? n * MM_PER_INCH : n;
}

export function parseNumberInput(raw: string): number | null {
  const s = raw.trim().replace(/,/g, '').replace(/\s*(mm³|mm3|mm\^3|mm|g|°|deg)$/i, '');
  if (!/^-?(\d+(\.\d+)?|\.\d+)(e-?\d+)?$/i.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

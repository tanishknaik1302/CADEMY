import { describe, expect, it } from 'vitest';
import { formatDimension, formatDimensionValue, groupThousands, parseLengthInput, parseNumberInput, trimNumber } from './units';

describe('number formatting', () => {
  it('trims trailing zeros and never prints -0', () => {
    expect(trimNumber(1.5, 3)).toBe('1.5');
    expect(trimNumber(2, 2)).toBe('2');
    expect(trimNumber(-0.0001, 2)).toBe('0');
  });

  it('groups thousands in the integer part only', () => {
    expect(groupThousands('1234567.891')).toBe('1,234,567.891');
    expect(groupThousands('-12345')).toBe('-12,345');
  });
});

describe('formatDimension', () => {
  it('shows metric values as authored', () => {
    expect(formatDimension(50, 'length', 'metric')).toBe('50 mm');
    expect(formatDimension(12_345.6, 'volume', 'metric')).toBe('12,345.6 mm³');
    expect(formatDimension(45, 'angle', 'metric')).toBe('45°');
    expect(formatDimension(3, 'count', 'metric')).toBe('3');
    expect(formatDimension(0.45, 'ratio', 'metric')).toBe('0.45');
    expect(formatDimension(120, 'mass', 'metric')).toBe('120 g');
  });

  it('converts to imperial for display and keeps the canonical value alongside', () => {
    expect(formatDimension(50, 'length', 'imperial')).toBe('1.969 in (50 mm)');
    expect(formatDimension(25.4, 'length', 'imperial')).toBe('1 in (25.4 mm)');
    expect(formatDimension(45, 'angle', 'imperial')).toBe('45°');
  });

  it('prints bare numbers inside drawings', () => {
    expect(formatDimensionValue(12.7, 'length', 'metric')).toBe('12.7');
    expect(formatDimensionValue(12.7, 'length', 'imperial')).toBe('0.5');
  });
});

describe('input parsing', () => {
  it('parses lengths in mm or inches', () => {
    expect(parseLengthInput('12.5 mm')).toBe(12.5);
    expect(parseLengthInput('0.5in')).toBeCloseTo(12.7);
    expect(parseLengthInput('1"')).toBeCloseTo(25.4);
    expect(parseLengthInput('2,941.1')).toBe(2941.1);
    expect(parseLengthInput('abc')).toBeNull();
  });

  it('parses numbers with a trailing unit', () => {
    expect(parseNumberInput('2,941.1 mm³')).toBe(2941.1);
    expect(parseNumberInput('45°')).toBe(45);
    expect(parseNumberInput('1e3')).toBe(1000);
    expect(parseNumberInput('')).toBeNull();
    expect(parseNumberInput('12 apples')).toBeNull();
  });
});

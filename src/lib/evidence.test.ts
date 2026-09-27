import { describe, expect, it } from 'vitest';
import type { EvidenceSpec } from '@/curriculum/types';
import { checkEvidence } from './evidence';

const spec = (s: Partial<EvidenceSpec> & Pick<EvidenceSpec, 'kind'>): EvidenceSpec => ({ id: 'x', label: 'X', required: true, help: '', ...s });

describe('checkEvidence', () => {
  const volume = spec({ kind: 'volume', expected: 10_000, relTol: 0.005 });

  it('accepts a volume inside the relative tolerance, with thousands separators', () => {
    expect(checkEvidence(volume, '10040').ok).toBe(true);
    expect(checkEvidence(volume, '10,049 mm³').ok).toBe(true);
    expect(checkEvidence(volume, '9951').ok).toBe(true);
  });

  it('rejects a volume outside the tolerance and says which way it is off', () => {
    const high = checkEvidence(volume, '10100');
    expect(high.ok).toBe(false);
    expect(high.message).toMatch(/Too much material/);
    const low = checkEvidence(volume, '9800');
    expect(low.message).toMatch(/Too little material/);
  });

  it('recognises values read in the wrong unit', () => {
    expect(checkEvidence(volume, '10').message).toMatch(/unit factor/); // cm³
    expect(checkEvidence(volume, '0.61024').message).toMatch(/unit factor/); // in³
  });

  it('checks lengths against an absolute tolerance', () => {
    const len = spec({ kind: 'length', expected: 40, absTol: 0.01 });
    expect(checkEvidence(len, '40.01').ok).toBe(true);
    expect(checkEvidence(len, '40 mm').ok).toBe(true);
    const off = checkEvidence(len, '40.02');
    expect(off.ok).toBe(false);
    expect(off.message).toContain('Expected 40 mm');
  });

  it('checks ranges without an expected value', () => {
    const min = spec({ kind: 'length', min: 5.25 });
    expect(checkEvidence(min, '5').message).toMatch(/Below the minimum of 5.25 mm/);
    expect(checkEvidence(min, '6').ok).toBe(true);
    const max = spec({ kind: 'mass', max: 120 });
    expect(checkEvidence(max, '121').message).toMatch(/Above the maximum of 120 g/);
  });

  it('accepts a count of zero when zero is expected', () => {
    expect(checkEvidence(spec({ kind: 'count', expected: 0, absTol: 0 }), '0').ok).toBe(true);
    expect(checkEvidence(spec({ kind: 'count', expected: 0, absTol: 0 }), '1').ok).toBe(false);
  });

  it('distinguishes required and optional blanks', () => {
    expect(checkEvidence(volume, '').message).toBe('Required.');
    expect(checkEvidence({ ...volume, required: false }, '  ').message).toBe('Not provided.');
  });

  it('rejects text where a number is needed', () => {
    expect(checkEvidence(spec({ kind: 'length', expected: 1, absTol: 0.1 }), 'abc').message).toBe('Enter a number in mm.');
  });

  it('records Onshape links and other https links, and rejects the rest', () => {
    const url = spec({ kind: 'url' });
    expect(checkEvidence(url, 'https://cad.onshape.com/documents/0123456789abcdef01234567/w/0123456789abcdef01234567/e/0123456789abcdef01234567').message).toBe('Onshape document link recorded.');
    expect(checkEvidence(url, 'https://example.com/report.pdf').message).toBe('Link recorded.');
    expect(checkEvidence(url, 'http://example.com').ok).toBe(false);
    expect(checkEvidence(url, 'not a link').ok).toBe(false);
  });
});

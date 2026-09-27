/**
 * Checks a learner-reported measurement against a project's evidence spec.
 * Shared by the browser (instant feedback) and the server (authoritative check
 * at completion time).
 */
import type { EvidenceSpec } from '@/curriculum/types';
import { isHttpsUrl, isOnshapeDocumentUrl } from './onshape-url';
import { MM3_PER_IN3, parseNumberInput } from './units';

export interface EvidenceResult {
  ok: boolean;
  message: string;
  value?: number;
}

const kindUnit: Record<string, string> = { length: 'mm', angle: '°', volume: 'mm³', mass: 'g', count: '', ratio: '' };

/** Ratios (entered ÷ expected mm³) that mean the value was read in another unit: cm³, m³, in³, or ×1000. */
const VOLUME_UNIT_SLIPS = [1e-3, 1e-9, 1 / MM3_PER_IN3, 1e3];

export function checkEvidence(spec: EvidenceSpec, raw: string | undefined): EvidenceResult {
  const input = (raw ?? '').trim();
  if (!input) return { ok: false, message: spec.required ? 'Required.' : 'Not provided.' };

  if (spec.kind === 'url') {
    if (isOnshapeDocumentUrl(input)) return { ok: true, message: 'Onshape document link recorded.' };
    if (isHttpsUrl(input)) return { ok: true, message: 'Link recorded.' };
    return { ok: false, message: 'Paste a full https:// link (an Onshape document link looks like https://cad.onshape.com/documents/…).' };
  }

  const value = parseNumberInput(input);
  if (value === null) return { ok: false, message: `Enter a number${kindUnit[spec.kind] ? ` in ${kindUnit[spec.kind]}` : ''}.` };

  if (spec.min !== undefined && value < spec.min) return { ok: false, value, message: `Below the minimum of ${spec.min}${kindUnit[spec.kind] ? ` ${kindUnit[spec.kind]}` : ''}.` };
  if (spec.max !== undefined && value > spec.max) return { ok: false, value, message: `Above the maximum of ${spec.max}${kindUnit[spec.kind] ? ` ${kindUnit[spec.kind]}` : ''}.` };

  if (spec.expected === undefined) return { ok: true, value, message: 'Within the required range.' };

  const expected = spec.expected;
  const diff = value - expected;
  const tol = Math.max(spec.absTol ?? 0, spec.relTol !== undefined ? Math.abs(expected) * spec.relTol : 0);
  if (Math.abs(diff) <= tol + 1e-12) {
    const pct = expected !== 0 ? Math.abs(diff / expected) * 100 : 0;
    return { ok: true, value, message: spec.kind === 'volume' || spec.kind === 'mass' ? `Within ${pct.toFixed(2)} % of target.` : 'Matches the specification.' };
  }

  if (spec.kind === 'volume' && expected > 0) {
    const ratio = value / expected;
    if (VOLUME_UNIT_SLIPS.some((f) => Math.abs(ratio / f - 1) < 0.02)) {
      return { ok: false, value, message: 'Off by a unit factor. Check that Mass properties is showing mm³, not cm³, m³ or in³.' };
    }
    const pct = (diff / expected) * 100;
    return {
      ok: false,
      value,
      message: `Off by ${pct > 0 ? '+' : ''}${pct.toFixed(2)} %. ${pct > 0 ? 'Too much material: a cut may be missing or too small, or a fillet you should suppress is active.' : 'Too little material: a size may be too small, or an extra cut crept in.'} Compare each dimension with the drawing.`,
    };
  }

  const unit = kindUnit[spec.kind] ? ` ${kindUnit[spec.kind]}` : '';
  return { ok: false, value, message: `Expected ${expected}${unit} (±${Number(tol.toFixed(4))}${unit}); you entered ${value}${unit}.` };
}

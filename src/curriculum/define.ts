/**
 * Authoring helpers for curriculum content. They keep project definitions compact
 * and make the dimension table the single source of truth for every number.
 */
import type {
  ChecklistItemSpec,
  DimensionKind,
  DimensionSpec,
  EvidenceSpec,
  MistakeSpec,
  ProjectSource,
  StepSpec,
} from './types';

type DimInput = { value: number; label: string; kind: DimensionKind; note?: string };

export const L = (value: number, label: string, note?: string): DimInput => ({ value, label, kind: 'length', note });
export const A = (value: number, label: string, note?: string): DimInput => ({ value, label, kind: 'angle', note });
export const N = (value: number, label: string, note?: string): DimInput => ({ value, label, kind: 'count', note });
export const R = (value: number, label: string, note?: string): DimInput => ({ value, label, kind: 'ratio', note });
export const M = (value: number, label: string, note?: string): DimInput => ({ value, label, kind: 'mass', note });

/**
 * Build a dimension table. Returns numeric values (`v`) for geometry maths and the
 * spec list stored with the project. Keys become {{dim:key}} / {key} tokens.
 */
export function dims<T extends Record<string, DimInput>>(spec: T): { v: { [K in keyof T]: number }; list: DimensionSpec[] } {
  const v = {} as { [K in keyof T]: number };
  const list: DimensionSpec[] = [];
  for (const [key, d] of Object.entries(spec)) {
    (v as Record<string, number>)[key] = d.value;
    list.push({ key, label: d.label, value: d.value, kind: d.kind, ...(d.note ? { note: d.note } : {}) });
  }
  return { v, list };
}

export const check = (ok: boolean, message: string) => ({ ok, message });

export const steps = (...pairs: [string, string][]): StepSpec[] => pairs.map(([title, body]) => ({ title, body }));

export const mistakes = (...pairs: [string, string][]): MistakeSpec[] => pairs.map(([mistake, fix]) => ({ mistake, fix }));

/** Checklist items; deliverables are required before completion. */
export function checklist(items: string[], deliverables: string[] = []): ChecklistItemSpec[] {
  return [
    ...items.map((text, i) => ({ id: `c${i + 1}`, text, deliverable: false })),
    ...deliverables.map((text, i) => ({ id: `d${i + 1}`, text, deliverable: true })),
  ];
}

export function volumeEvidence(expected: number, opts: { required?: boolean; help?: string; relTol?: number } = {}): EvidenceSpec {
  return {
    id: 'volume',
    label: 'Part volume from Mass properties',
    kind: 'volume',
    expected,
    relTol: opts.relTol ?? 0.005,
    required: opts.required ?? false,
    help:
      opts.help ??
      'Select the part and open Mass properties (lower-right of the graphics area). Enter the volume in mm³. A match within ±0.5 % confirms the overall sizes; it cannot show where features sit, so check hole and feature positions against the drawing with Measure.',
  };
}

export function massEvidence(expected: number, opts: { required?: boolean; help: string; relTol?: number }): EvidenceSpec {
  return { id: 'mass', label: 'Part mass', kind: 'mass', expected, relTol: opts.relTol ?? 0.01, required: opts.required ?? false, help: opts.help };
}

export function lengthEvidence(
  id: string,
  label: string,
  spec: { expected?: number; absTol?: number; min?: number; max?: number },
  help: string,
  required = true,
): EvidenceSpec {
  return { id, label, kind: 'length', ...spec, required, help };
}

export function angleEvidence(
  id: string,
  label: string,
  spec: { expected?: number; absTol?: number; min?: number; max?: number },
  help: string,
  required = true,
): EvidenceSpec {
  return { id, label, kind: 'angle', ...spec, required, help };
}

export function ratioEvidence(id: string, label: string, expected: number, help: string, required = true): EvidenceSpec {
  return { id, label, kind: 'ratio', expected, relTol: 0.002, required, help };
}

export function countEvidence(id: string, label: string, spec: { expected?: number; min?: number; max?: number }, help: string, required = true): EvidenceSpec {
  return { id, label, kind: 'count', ...spec, ...(spec.expected !== undefined ? { absTol: 0 } : {}), required, help };
}

export function urlEvidence(id: string, label: string, help: string, required = true): EvidenceSpec {
  return { id, label, kind: 'url', required, help };
}

type ProjectInput = Omit<ProjectSource, 'related' | 'checks' | 'evidence' | 'constraints' | 'engineeringObjectives'> &
  Partial<Pick<ProjectSource, 'related' | 'checks' | 'evidence' | 'constraints' | 'engineeringObjectives'>>;

export function project(p: ProjectInput): ProjectSource {
  return {
    related: [],
    checks: [],
    evidence: [],
    constraints: [],
    engineeringObjectives: [],
    ...p,
  };
}

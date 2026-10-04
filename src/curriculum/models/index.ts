/**
 * 3D models of project parts, built from each project's own dimension table, so the model
 * always matches the drawing and the numbers in the steps. Only parts whose model has been
 * checked are listed: see models.test.ts, which compares every model's volume with the
 * volume the project itself expects. Projects without a model show their drawing.
 */
import type { ModelSpec } from '@/lib/model3d/spec';
import { level1Models } from './level1';
import { level2Models } from './level2';
import { level3to5Models } from './level3to5';

/** Reads a dimension of the project by key (mm or degrees). */
export type Dims = (key: string) => number;
export type ModelBuilder = (d: Dims) => ModelSpec;

export const MODELS: Record<string, ModelBuilder> = { ...level1Models, ...level2Models, ...level3to5Models };

/**
 * Project pages offer the 3D model next to the drawing up to this difficulty (of 10). Beyond
 * it, reading the drawing without a model to look at is part of the skill being practised.
 */
export const MODEL_VIEW_MAX_DIFFICULTY = 5;

/** Parts that show a level well on the Learn stage, in order of preference. */
export const FEATURED = ['phone-stand', 'chess-pawn', 'v-belt-pulley', 'pillow-block', 'pipe-tee', 'nema17-bracket', 'garden-edging', 'surface-bowl', 'layout-clamp', 'machinable-plate', 'sheet-u-channel', 'robust-rebuild', 'plan-storage-family'];

/** Up to `n` of the given project slugs that have models: featured parts first, then in order. */
export function pickShowcase(slugs: string[], n = 3) {
  const modelled = slugs.filter(hasModel);
  const featured = FEATURED.filter((x) => modelled.includes(x));
  return [...featured, ...modelled.filter((x) => !featured.includes(x))].slice(0, n);
}

export function hasModel(slug: string) {
  return slug in MODELS;
}

/** The model for a project, from its (possibly admin-edited) dimensions; null when it has none. */
export function modelFor(slug: string, dims: { key: string; value: number }[]): ModelSpec | null {
  const builder = MODELS[slug];
  if (!builder) return null;
  const values = new Map(dims.map((d) => [d.key, d.value]));
  const d: Dims = (key) => {
    const v = values.get(key);
    if (v === undefined) throw new Error(`model for ${slug}: no dimension "${key}"`);
    return v;
  };
  try {
    return builder(d);
  } catch (error) {
    console.error('[models]', error);
    return null;
  }
}

/**
 * 3D models for project parts (src/curriculum/models), built from each project's dimensions
 * as stored, so an admin edit to a size changes the model too. Published projects only.
 */
import 'server-only';
import { and, eq, inArray } from 'drizzle-orm';
import { MODELS, modelFor } from '@/curriculum/models';
import type { ModelSpec } from '@/lib/model3d/spec';
import { getDb } from '../db/client';
import * as t from '../db/schema';

/** Models by project slug, for those of `slugs` that have one (all modelled projects when omitted). */
export async function getPartModels(slugs?: string[]): Promise<Record<string, ModelSpec>> {
  const wanted = (slugs ?? Object.keys(MODELS)).filter((slug) => slug in MODELS);
  if (!wanted.length) return {};
  const rows = await getDb()
    .select({ slug: t.project.slug, dimensions: t.project.dimensions })
    .from(t.project)
    .where(and(inArray(t.project.slug, wanted), eq(t.project.published, true)));
  const out: Record<string, ModelSpec> = {};
  for (const r of rows) {
    const spec = modelFor(r.slug, r.dimensions);
    if (spec) out[r.slug] = spec;
  }
  return out;
}

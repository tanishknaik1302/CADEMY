import type { DimensionSpec } from '@/curriculum/types';
import { formatDimension, type UnitSystem } from './units';

/** Plain-text rendering of curriculum prose markup (for metadata, titles and server-built strings). */
export function proseToText(text: string, ctx: { dims?: DimensionSpec[]; units?: UnitSystem; skillNames?: Record<string, string> } = {}): string {
  const dims = new Map((ctx.dims ?? []).map((d) => [d.key, d]));
  return text
    .replace(/\{\{dim:([A-Za-z0-9_]+)\}\}/g, (_, k: string) => {
      const d = dims.get(k);
      return d ? formatDimension(d.value, d.kind, ctx.units ?? 'metric') : k;
    })
    .replace(/\{\{skill:([a-z0-9-]+)\}\}/g, (_, k: string) => ctx.skillNames?.[k] ?? k.replace(/-/g, ' '))
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1');
}

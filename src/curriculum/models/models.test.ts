import { describe, expect, it } from 'vitest';
import { projects } from '@/curriculum';
import { buildModel, cleanMeshBest, volumeOf } from '@/lib/model3d/build';
import { MODELS, modelFor } from './index';

/**
 * Every 3D model must match its project: the same volume the project expects from the
 * learner's measurement, within the 0.5 % the project itself allows. It must also be a
 * drawable solid: (almost) every edge shared by exactly two faces.
 */
describe('part models', () => {
  for (const slug of Object.keys(MODELS)) {
    it(`${slug} matches its project`, () => {
      const p = projects.find((x) => x.slug === slug);
      expect(p, 'project exists').toBeTruthy();
      const spec = modelFor(slug, p!.dimensions);
      expect(spec, 'model builds').toBeTruthy();
      const g = buildModel(spec!);
      const clean = cleanMeshBest(g);
      expect(clean.openEdges / clean.edgeCount, `${clean.openEdges} unmatched edges`).toBeLessThan(0.01);
      const ev = p!.evidence.find((e) => e.kind === 'volume');
      expect(ev && 'expected' in ev && typeof ev.expected === 'number', 'project has an expected volume').toBe(true);
      const expected = (ev as { expected: number }).expected;
      const v = volumeOf(g);
      expect(Math.abs(v - expected) / expected, `volume ${v.toFixed(1)} vs ${expected.toFixed(1)} mm³`).toBeLessThan(0.005);
    });
  }
});
